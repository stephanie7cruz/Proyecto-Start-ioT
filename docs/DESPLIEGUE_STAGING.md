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

## Pendiente antes de producción
DNS (`startiot.co`, `api.startiot.co`), NIT y domicilio en legales, llaves Dropi, repo definitivo (`github_repo` en `environments/*.tfvars`).
