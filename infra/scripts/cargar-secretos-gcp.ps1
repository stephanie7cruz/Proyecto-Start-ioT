<#
.SYNOPSIS
  Carga en Secret Manager los secretos de Start IoT, pidiéndolos uno a uno (como agentWallet-infra).
.DESCRIPTION
  Los valores se piden con Read-Host -AsSecureString: no se ven, no quedan en el historial y van a gcloud por
  entrada estándar. Salta los que ya tienen valor salvo -Forzar o -Solo. Enter vacío = saltar ese secreto.
.EXAMPLE
  .\infra\scripts\cargar-secretos-gcp.ps1 -Ambiente staging
  .\infra\scripts\cargar-secretos-gcp.ps1 -Ambiente staging -Solo WOMPI_PUBLIC_KEY
#>
param(
  [ValidateSet('staging', 'production')][string]$Ambiente = 'staging',
  [string]$Solo = '',
  [switch]$Forzar
)
# 'Continue': en Windows PowerShell 5.1 cualquier línea de gcloud en stderr (p. ej. «Listed 0 items») aborta con 'Stop'.
$ErrorActionPreference = 'Continue'
$proyecto = if ($Ambiente -eq 'production') { 'startiot-prod' } else { 'startiot-staging' }
$prefijo = if ($Ambiente -eq 'production') { 'startiot' } else { 'startiot-staging' }
$sandbox = $Ambiente -ne 'production'

# Nombre de la variable -> de dónde sale. En el orden en que hacen falta para arrancar.
$secretos = [ordered]@{
  DB_URL                 = 'Neon -> proyecto startiot -> Connect -> JDBC: jdbc:postgresql://<host>/<base>?sslmode=require'
  DB_USER                = 'Neon -> el rol de la cadena'
  DB_PASSWORD            = 'Neon -> la contraseña del rol'
  JWT_SECRET             = 'Cualquier texto aleatorio de 32+ caracteres (deja vacío y lo genero yo)'
  INTERNAL_TOKEN         = 'Texto aleatorio para Cloud Scheduler (deja vacío y lo genero yo)'
  ADMIN_EMAIL            = 'Correo del admin del portal'
  ADMIN_PASSWORD         = 'Contraseña del admin del portal'
  WOMPI_PUBLIC_KEY       = $(if ($sandbox) { 'Wompi SANDBOX -> Desarrolladores -> llave pública (pub_test_...)' } else { 'Wompi -> llave pública (pub_prod_...)' })
  WOMPI_INTEGRITY_SECRET = $(if ($sandbox) { 'Wompi SANDBOX -> Secretos -> Integridad (test_integrity_...)' } else { 'Wompi -> Integridad (prod_integrity_...)' })
  WOMPI_EVENTS_SECRET    = $(if ($sandbox) { 'Wompi SANDBOX -> Secretos -> Eventos (test_events_...)' } else { 'Wompi -> Eventos (prod_events_...)' })
  CRM_URL                = 'URL /exec del Apps Script del CRM'
  CRM_API_KEY            = 'La API key del CRM'
  DROPI_BASE_URL         = 'Dropi -> URL de la API (vacío si aún no)'
  DROPI_TOKEN            = 'Dropi -> token de integración (vacío si aún no)'
}
$aleatorios = @('JWT_SECRET', 'INTERNAL_TOKEN')

foreach ($nombre in $secretos.Keys) {
  if ($Solo -and $nombre -ne $Solo) { continue }
  $id = "$prefijo-" + $nombre.ToLower().Replace('_', '-')
  $tiene = gcloud secrets versions list $id --project=$proyecto --filter='state:ENABLED' --limit=1 --format='value(name)' 2>$null
  if ($tiene -and -not ($Forzar -or $Solo)) { Write-Host "ok  $nombre"; continue }
  Write-Host "`n$nombre  ->  $($secretos[$nombre])"
  $seguro = Read-Host -AsSecureString 'Valor (Enter para saltar)'
  $valor = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($seguro))
  if (-not $valor -and $aleatorios -contains $nombre) {
    $valor = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
  }
  if (-not $valor) { Write-Host "salto $nombre"; continue }
  if ($sandbox -and $nombre -like 'WOMPI_*' -and $valor -match '^(pub_prod_|prod_)') {
    Write-Warning "Esa llave es de PRODUCCIÓN y esto es staging: no la cargo."; continue
  }
  $valor | gcloud secrets versions add $id --project=$proyecto --data-file=- 2>$null | Out-Null
  $ok = $LASTEXITCODE -eq 0
  $valor = $null
  if ($ok) { Write-Host "cargado $nombre" } else { Write-Warning "No se pudo cargar $nombre (revisa permisos o el nombre del proyecto)." }
}
Write-Host "`nPara que Cloud Run tome los valores nuevos: gcloud run services update startiot-api$(if ($sandbox) {'-staging'}) --region us-central1 --project $proyecto"
