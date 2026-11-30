# Salir a staging en GCP (patrón AgentWallet)

Un proyecto por ambiente (`startiot-staging`, `startiot-prod`), facturación de AgentWallet, región `us-central1`, Postgres en Neon, Wompi **sandbox** en staging. Todo en `infra/`.

| Paso | Comando | Quién |
|---|---|---|
| 1. Proyecto, facturación y bucket de estado | `.\infra\scripts\crear-proyecto.ps1 -Ambiente staging` | Tú (crea recursos con costo) |
| 2. Infra (Cloud Run con imagen de ejemplo, secretos vacíos, Scheduler, WIF) | `bash infra/scripts/tf.sh staging apply` | Tú o yo con tu OK |
| 3. Base Neon: proyecto `startiot`, base `startiot_staging` | consola de Neon | Tú |
| 4. Secretos (Neon, JWT, admin, Wompi sandbox, CRM, Dropi) | `.\infra\scripts\cargar-secretos-gcp.ps1 -Ambiente staging` | Tú: pide cada valor oculto |
| 5. GitHub → Settings → Environments → `staging`: variables `GCP_PROJECT`, `WIF_PROVIDER`, `DEPLOYER_SA`, `API_URL` | valores de `bash infra/scripts/tf.sh staging output` | Tú |
| 6. Desplegar | push a `main` o «Run workflow» Deploy → staging | — |
| 7. Wompi sandbox → Desarrolladores → URL de eventos | salida `wompi_eventos_url` | Tú |

## Wompi
- Staging usa llaves `pub_test_` / `test_integrity_` / `test_events_`; el cargador rechaza llaves de producción en staging.
- El checkout es el mismo (`checkout.wompi.co`); el ambiente lo define la llave.
- Prueba: tarjeta aprobada `4242 4242 4242 4242`, rechazada `4111 1111 1111 1111` (sandbox de Wompi).
- Producción: mismas llaves pero `pub_prod_…`, en `startiot-prod`, solo tras aprobar el entorno `prod` en GitHub.

## Pendiente antes de producción (29 nov 2026)
1. Wompi: llaves `pub_prod_` / `prv_prod_` / integridad / eventos, y registrar en el panel la URL de eventos (`terraform output wompi_eventos_url`).
2. Dominio `startiot.co` y `api.startiot.co` (DNS hacia Cloud Run).
3. Base de producción en Neon (separada de staging) y rotar las credenciales expuestas (Bold, API key del CRM, Neon, tokens de Dropi).
4. Dropi: autorizar la IP fija de cada ambiente (staging `136.64.208.192`; producción: `terraform output ip_salida` tras el apply).
5. Crear el proyecto: `.\infra\scripts\crear-proyecto.ps1 -Ambiente production`, luego `bash infra/scripts/tf.sh production plan` (revisar) y `apply`, cargar secretos con `cargar-secretos-gcp.ps1 -Ambiente production` y aprobar los PR `portal-start` → `main`.
6. Probar en staging una compra completa con Wompi sandbox (crea registros reales en el CRM).

## IP de salida fija (Dropi)
El backend sale por Cloud NAT con una IP reservada (`google_compute_address.salida`, output `ip_salida`). Dropi solo acepta llamadas desde IPs que su equipo de TI registra.

## Estado (26 nov 2026)
- Hecho: proyecto `startiot-staging` (número 583809193066) ligado a la facturación de AgentWallet; bucket `startiot-tfstate-staging`; Terraform aplicado (APIs, Artifact Registry, cuentas de servicio, 14 secretos, WIF para GitHub, web en `https://startiot-web-staging-mftyetukeq-uc.a.run.app` con imagen de ejemplo). `INTERNAL_TOKEN` generado al azar en Secret Manager (no se mostró).
- Ningún recurso de otros proyectos (agentwallet-*) se tocó: el plan tenía 50 altas, 0 cambios y 0 destrucciones, todas en `startiot-staging`.
- Falta: el backend `startiot-api-staging` no arranca hasta que los secretos tengan valor (Cloud Run lo exige). Luego `bash infra/scripts/tf.sh staging apply` termina lo que queda (API pública y Scheduler).
- Valores para GitHub → Environments → `staging`: `GCP_PROJECT=startiot-staging`, `WIF_PROVIDER=projects/583809193066/locations/global/workloadIdentityPools/github-staging/providers/github`, `DEPLOYER_SA=startiot-deployer-staging@startiot-staging.iam.gserviceaccount.com`, `EDIFICA_URL=https://aw-landing-staging-714734247929.us-central1.run.app`, `API_URL` = la URL del API cuando exista.
- Todos los secretos deben tener valor; si aún no hay Dropi, escribe un espacio en `DROPI_BASE_URL` y `DROPI_TOKEN` (el backend lo trata como vacío y no sincroniza).

## Repos de la organización (26 nov 2026)
| Repo | Contenido | Workflow | Ambientes |
|---|---|---|---|
| `startiotesystem-cloud/startiot-ecommerce-web` | `frontend/`, `infra/`, `docs/` | `Deploy web` | `staging` (GCP_PROJECT, WIF_PROVIDER, DEPLOYER_SA, API_URL, EDIFICA_URL) y `prod` (solo desde `main`) |
| `startiotesystem-cloud/startiot-ecommerce-backend` | el backend en la raíz | `Deploy API` | `staging` (GCP_PROJECT, WIF_PROVIDER, DEPLOYER_SA) y `prod` (solo desde `main`) |

- Se subió una versión limpia sin el historial anterior: tenía la API key del CRM y las llaves de Bold (ya retiradas del código). **Rotar** la llave secreta de Bold y la API key del CRM.
- El plan gratuito de GitHub no permite revisores obligatorios en repos privados: `prod` solo se protege por rama (`main`).
- `API_URL` de staging: `https://startiot-api-staging-583809193066.us-central1.run.app` (formato fijo de Cloud Run por número de proyecto).
- Imágenes en `us-central1-docker.pkg.dev/startiot-staging/startiot/{api,web}`.
