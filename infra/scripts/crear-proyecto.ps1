<#
.SYNOPSIS
  Crea el proyecto GCP de un ambiente, lo liga a la facturación de AgentWallet y crea su bucket de estado.
  Idempotente: lo que ya existe se salta.
.EXAMPLE
  .\infra\scripts\crear-proyecto.ps1 -Ambiente staging
#>
param(
  [ValidateSet('staging', 'production')][string]$Ambiente = 'staging',
  # La misma cuenta de facturación de agentwallet-staging / agentwallet-prod.
  [string]$Facturacion = '019E0A-D5D88C-010B9E',
  [string]$Region = 'us-central1'
)
# 'Continue': en Windows PowerShell 5.1 cualquier línea de gcloud en stderr aborta con 'Stop'.
$ErrorActionPreference = 'Continue'
$proyecto = if ($Ambiente -eq 'production') { 'startiot-prod' } else { 'startiot-staging' }
$bucket = if ($Ambiente -eq 'production') { 'startiot-tfstate-prod' } else { 'startiot-tfstate-staging' }

if (-not (gcloud projects describe $proyecto --format='value(projectId)' 2>$null)) {
  gcloud projects create $proyecto --name="Start IoT $Ambiente"
}
gcloud billing projects link $proyecto --billing-account=$Facturacion
gcloud services enable storage.googleapis.com cloudresourcemanager.googleapis.com serviceusage.googleapis.com --project=$proyecto
if (-not (gcloud storage buckets describe "gs://$bucket" --format='value(name)' 2>$null)) {
  gcloud storage buckets create "gs://$bucket" --project=$proyecto --location=$Region --uniform-bucket-level-access
  gcloud storage buckets update "gs://$bucket" --versioning
}
Write-Host "Listo: $proyecto con estado en gs://$bucket. Sigue: bash infra/scripts/tf.sh $Ambiente apply"
