# Start IoT en GCP: Artifact Registry, Secret Manager, Cloud Run web + api, Scheduler y WIF para GitHub Actions.
# Mismo modelo que agentWallet-infra: un proyecto por ambiente (startiot-staging / startiot-prod), cada uno con su
# bucket de estado. Siempre por el envoltorio, que fija bucket, prefijo y var-file a la vez:
#   ../scripts/tf.sh staging plan
# Los VALORES de los secretos se cargan con ../scripts/cargar-secretos-gcp.ps1; aquí solo se crean los contenedores.

terraform {
  required_version = ">= 1.6"
  required_providers {
    google = { source = "hashicorp/google", version = "~> 6.0" }
  }
  backend "gcs" {} # bucket y prefijo los pone scripts/tf.sh
}

variable "project_id" { type = string }
variable "entorno" {
  type        = string
  description = "staging | prod"
}
variable "region" {
  type    = string
  default = "us-central1" # la de AgentWallet
}
variable "github_repos" {
  description = "Repos de GitHub (dueño/repo) que pueden desplegar en este proyecto: el web y el backend."
  type        = list(string)
}
variable "image_tag" {
  type        = string
  description = "Vacío en el primer apply: el registro aún no tiene imágenes y se arranca con la de ejemplo de Google; luego el pipeline cambia la imagen"
  default     = ""
}
variable "web_url" {
  type        = string
  description = "Origen público del portal (CORS y retorno de Wompi). Vacío = la URL run.app del servicio web"
  default     = ""
}
variable "api_url" {
  type        = string
  description = "URL pública de la API (Scheduler). Vacío = la URL run.app del servicio api"
  default     = ""
}

provider "google" {
  project = var.project_id
  region  = var.region
}

locals {
  sufijo   = var.entorno == "prod" ? "" : "-${var.entorno}"
  registro = "${var.region}-docker.pkg.dev/${var.project_id}/startiot"
  # Hasta que haya DNS se usan las URL run.app (como AgentWallet en staging).
  imagen  = { for k in ["api", "web"] : k => var.image_tag == "" ? "us-docker.pkg.dev/cloudrun/container/hello" : "${local.registro}/${k}:${var.image_tag}" }
  web_url = var.web_url != "" ? var.web_url : google_cloud_run_v2_service.web.uri
  api_url = var.api_url != "" ? var.api_url : google_cloud_run_v2_service.api.uri
  secretos = [
    "DB_URL", "DB_USER", "DB_PASSWORD", "JWT_SECRET", "ADMIN_EMAIL", "ADMIN_PASSWORD", "INTERNAL_TOKEN",
    "CRM_URL", "CRM_API_KEY",
    "WOMPI_PUBLIC_KEY", "WOMPI_INTEGRITY_SECRET", "WOMPI_EVENTS_SECRET",
    "DROPI_BASE_URL", "DROPI_TOKEN",
  ]
}

resource "google_project_service" "apis" {
  for_each = toset([
    "run.googleapis.com", "artifactregistry.googleapis.com", "secretmanager.googleapis.com",
    "cloudscheduler.googleapis.com", "iamcredentials.googleapis.com", "sts.googleapis.com",
    "compute.googleapis.com",
  ])
  service            = each.value
  disable_on_destroy = false
}

resource "google_artifact_registry_repository" "startiot" {
  location      = var.region
  repository_id = "startiot"
  format        = "DOCKER"
  cleanup_policies {
    id     = "conservar-20"
    action = "KEEP"
    most_recent_versions { keep_count = 20 }
  }
  depends_on = [google_project_service.apis]
}

# ── Identidades ──
resource "google_service_account" "api" {
  account_id   = "startiot-api${local.sufijo}"
  display_name = "Start IoT API (${var.entorno})"
}

resource "google_service_account" "web" {
  account_id   = "startiot-web${local.sufijo}"
  display_name = "Start IoT web (${var.entorno})"
}

resource "google_service_account" "deployer" {
  account_id   = "startiot-deployer${local.sufijo}"
  display_name = "GitHub Actions deploy (${var.entorno})"
}

# ── Secretos (solo contenedores) ──
resource "google_secret_manager_secret" "s" {
  for_each  = toset(local.secretos)
  secret_id = "startiot${local.sufijo}-${lower(replace(each.value, "_", "-"))}"
  replication {
    auto {}
  }
  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_iam_member" "api_lee" {
  for_each  = google_secret_manager_secret.s
  secret_id = each.value.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.api.email}"
}

# ── Cloud Run ──
resource "google_cloud_run_v2_service" "api" {
  name     = "startiot-api${local.sufijo}"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.api.email
    scaling {
      min_instance_count = 0
      max_instance_count = 3
    }
    # Todo lo que sale del backend pasa por la red del proyecto y el NAT con IP fija (Dropi exige registrar la IP).
    vpc_access {
      egress = "ALL_TRAFFIC"
      network_interfaces {
        network    = google_compute_network.red.id
        subnetwork = google_compute_subnetwork.run.id
      }
    }
    containers {
      image = local.imagen.api
      ports { container_port = 8080 }
      resources {
        limits            = { cpu = "1", memory = "1Gi" }
        startup_cpu_boost = true
      }
      env {
        name = "CORS_ORIGINS"
        # Cloud Run le da al web dos URL (…-<hash>-uc.a.run.app y …-<número>.<región>.run.app): se aceptan todas.
        value = join(",", distinct(concat([local.web_url], google_cloud_run_v2_service.web.urls)))
      }
      env {
        name  = "WOMPI_REDIRECT_BASE"
        value = "${local.web_url}/pedido/"
      }
      dynamic "env" {
        for_each = google_secret_manager_secret.s
        content {
          name = env.key
          value_source {
            secret_key_ref {
              secret  = env.value.secret_id
              version = "latest"
            }
          }
        }
      }
      startup_probe {
        http_get { path = "/actuator/health/readiness" }
        initial_delay_seconds = 10
        period_seconds        = 5
        failure_threshold     = 24
      }
      liveness_probe {
        http_get { path = "/actuator/health/liveness" }
      }
    }
  }
  # Con egress ALL_TRAFFIC el backend solo llega a la base de datos y a Dropi si el NAT ya existe.
  depends_on = [google_secret_manager_secret_iam_member.api_lee, google_compute_router_nat.nat]
  lifecycle {
    ignore_changes = [template[0].containers[0].image] # la imagen la cambia el pipeline
  }
}

resource "google_cloud_run_v2_service" "web" {
  name     = "startiot-web${local.sufijo}"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.web.email
    scaling {
      min_instance_count = 0
      max_instance_count = 5
    }
    containers {
      image = local.imagen.web
      ports { container_port = 4000 }
      resources {
        limits            = { cpu = "1", memory = "512Mi" }
        startup_cpu_boost = true
      }
    }
  }
  lifecycle {
    ignore_changes = [template[0].containers[0].image]
  }
}

resource "google_cloud_run_v2_service_iam_member" "publico" {
  for_each = { api = google_cloud_run_v2_service.api.name, web = google_cloud_run_v2_service.web.name }
  name     = each.value
  location = var.region
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# ── Tareas: outbox CRM + Dropi cada hora aunque Cloud Run esté en cero ──
data "google_secret_manager_secret_version" "internal_token" {
  secret = google_secret_manager_secret.s["INTERNAL_TOKEN"].secret_id
}

resource "google_cloud_scheduler_job" "tick" {
  name      = "startiot-tick${local.sufijo}"
  region    = var.region
  schedule  = "0 * * * *"
  time_zone = "America/Bogota"
  http_target {
    http_method = "POST"
    uri         = "${local.api_url}/internal/tick"
    headers     = { "X-Internal-Token" = data.google_secret_manager_secret_version.internal_token.secret_data }
  }
  depends_on = [google_project_service.apis]
}

# ── GitHub Actions → GCP sin llaves (Workload Identity Federation) ──
resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "github${local.sufijo}"
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github"
  attribute_mapping = {
    "google.subject"       = "assertion.sub"
    "attribute.repository" = "assertion.repository"
    "attribute.ref"        = "assertion.ref"
  }
  attribute_condition = join(" || ", [for r in var.github_repos : "assertion.repository == '${r}'"])
  oidc { issuer_uri = "https://token.actions.githubusercontent.com" }
}

resource "google_service_account_iam_member" "wif" {
  for_each           = toset(var.github_repos)
  service_account_id = google_service_account.deployer.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository/${each.value}"
}

resource "google_project_iam_member" "deployer" {
  for_each = toset(["roles/run.developer", "roles/artifactregistry.writer"])
  project  = var.project_id
  role     = each.value
  member   = "serviceAccount:${google_service_account.deployer.email}"
}

resource "google_service_account_iam_member" "deployer_actua_como" {
  for_each           = { api = google_service_account.api.name, web = google_service_account.web.name }
  service_account_id = each.value
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.deployer.email}"
}

# ── IP de salida fija del backend (Direct VPC egress + Cloud NAT) ──
# Dropi solo acepta llamadas desde IPs registradas en su lista de plataformas habilitadas.
resource "google_compute_network" "red" {
  name                    = "startiot${local.sufijo}"
  auto_create_subnetworks = false
  depends_on              = [google_project_service.apis]
}

resource "google_compute_subnetwork" "run" {
  name          = "startiot-run${local.sufijo}"
  region        = var.region
  network       = google_compute_network.red.id
  ip_cidr_range = "10.10.0.0/24"
}

resource "google_compute_address" "salida" {
  name   = "startiot-salida${local.sufijo}"
  region = var.region
}

resource "google_compute_router" "router" {
  name    = "startiot-router${local.sufijo}"
  region  = var.region
  network = google_compute_network.red.id
}

resource "google_compute_router_nat" "nat" {
  name                               = "startiot-nat${local.sufijo}"
  router                             = google_compute_router.router.name
  region                             = var.region
  nat_ip_allocate_option             = "MANUAL_ONLY"
  nat_ips                            = [google_compute_address.salida.self_link]
  source_subnetwork_ip_ranges_to_nat = "ALL_SUBNETWORKS_ALL_IP_RANGES"
}

output "ip_salida" {
  description = "IP fija desde la que sale el backend: la que se registra en Dropi."
  value       = google_compute_address.salida.address
}

output "api_uri" { value = google_cloud_run_v2_service.api.uri }
output "web_uri" { value = google_cloud_run_v2_service.web.uri }
output "wompi_eventos_url" {
  description = "Pegar en Wompi → Desarrolladores → URL de eventos (sandbox en staging)"
  value       = "${local.api_url}/api/pagos/wompi/eventos"
}
output "wif_provider" { value = google_iam_workload_identity_pool_provider.github.name }
output "deployer_sa" { value = google_service_account.deployer.email }

# El permiso de WIF pasó de un solo repo a uno por repo: se conserva el existente del repo web.
moved {
  from = google_service_account_iam_member.wif
  to   = google_service_account_iam_member.wif["startiotesystem-cloud/startiot-ecommerce-web"]
}
