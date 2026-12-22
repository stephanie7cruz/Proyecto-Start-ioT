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

## Correo del alta verificada con Resend (21 dic 2026)
Por defecto no se envía ningún correo real: sin `CORREO_PROVEEDOR` no hay proveedor y, con `ALTA_VERIFICADA=false` (valor por defecto), sigue activa el alta anterior. Las pruebas y el arnés E2E ponen su propio buzón simulado.

- **Dominio:** `startaisoft.com` en Cloudflare ya tiene DKIM (`resend._domainkey`), MX y SPF de `send.startaisoft.com` y DMARC `p=none`. No hay que tocar el DNS.
- **Secreto:** `startiot-staging-resend-api-key` (en producción, `startiot-resend-api-key`), expuesto como `RESEND_API_KEY`. La clave nunca va en el repo, los registros ni las pruebas.
- **Variables opcionales:** `CORREO_REMITENTE` (por defecto `Start IoT <no-reply@startaisoft.com>`), `CORREO_TIMEOUT_MS` (5000), `CORREO_LIMITE_DIA` (100) y `CORREO_LIMITE_MES` (3000).
- **Cupo:** el plan gratuito de Resend admite 100 correos al día y 3 000 al mes. El contador vive en `alta_cupo` (V13) y cuenta por día UTC. Si se agota, `/usuarios/crear` responde 503 «No se pudo enviar el código. Intenta más tarde.» para cualquier correo, tenga cuenta o no, y no llama a Resend. Si otra aplicación usa la misma cuenta de Resend (AgentWallet tiene sus propios secretos `core-*-resend-api-key`), el cupo se comparte: baja `CORREO_LIMITE_DIA` y `CORREO_LIMITE_MES`.
- **Fallos:** un solo reintento ante 5xx, 429 o tiempo agotado, con la misma `Idempotency-Key`, así que el correo no se duplica. Un 4xx no se reintenta. Si falla, se retira el código y se responde 503. Los registros solo guardan el estado HTTP, el tipo de error y el intento.

### Activar en staging (Cristian)
1. En Resend, en API Keys, crea una clave con permiso **Sending access** y limitada al dominio `startaisoft.com`.
2. Guarda la clave sin que quede en el historial: `.\infra\scripts\cargar-secretos-gcp.ps1` no la conoce todavía, así que escríbela en un archivo fuera de git y usa `gcloud secrets create startiot-staging-resend-api-key --project startiot-staging --replication-policy=automatic --data-file=<archivo>`. Después borra el archivo.
3. Da acceso a la API: `gcloud secrets add-iam-policy-binding startiot-staging-resend-api-key --project startiot-staging --member=serviceAccount:startiot-api-staging@startiot-staging.iam.gserviceaccount.com --role=roles/secretmanager.secretAccessor`.
4. Conecta el proveedor sin activar todavía el alta nueva: `gcloud run services update startiot-api-staging --project startiot-staging --region us-central1 --update-secrets=RESEND_API_KEY=startiot-staging-resend-api-key:latest --update-env-vars=CORREO_PROVEEDOR=resend`. Si la clave falta, la revisión no arranca y el tráfico sigue en la anterior.
5. Cuando la web nueva esté publicada, revisa el punto «Antes de activar el alta verificada» y luego ejecuta `gcloud run services update startiot-api-staging --project startiot-staging --region us-central1 --update-env-vars=ALTA_VERIFICADA=true`.
6. Para que dure, agrega `RESEND_API_KEY` a `local.secretos` y `CORREO_PROVEEDOR` y `ALTA_VERIFICADA` como `env` en `infra/terraform/main.tf`. Si no lo haces, el siguiente `tf.sh apply` borra lo que configuraste a mano. No se agregó antes porque Cloud Run exige que cada secreto referenciado tenga valor.

### Revertir
- **Solo el alta:** `gcloud run services update startiot-api-staging --project startiot-staging --region us-central1 --remove-env-vars=ALTA_VERIFICADA` vuelve al alta anterior y deja de enviar correos.
- **El proveedor:** añade `--remove-env-vars=CORREO_PROVEEDOR --remove-secrets=RESEND_API_KEY`. Si la clave pudo filtrarse, revócala en Resend.
- **El código:** `git revert` de los commits. Las tablas `alta_*` son aditivas y la imagen anterior arranca con ellas. `backend/ops/rollback-stg36.sql` solo se usa en una base desechable `stg36`.

### Antes de activar el alta verificada
- **Cabecera `X-Forwarded-For` en Cloud Run.** Una petición con una sola línea debe contar la IP real. Con dos líneas, todas las peticiones comparten el cupo `varias-cabeceras`, así que nadie gana cupo falsificándolas. Compruébalo en la prueba temporal de staging antes de activar.
- **Orden de despliegue.** Publica la web antes que la API, o las dos juntas. Desde ahora `/api/leads` exige `aceptaDatos: true`, y una pestaña con la web anterior recibirá 400 con el aviso de contacto.

## Migraciones de ramas en paralelo (21 dic 2026)
`cat06` y `kit02` traen `V11__pedido_item_costo.sql`; el alta trae V12 y V13. La base de staging está en V10: lo confirman los registros de Flyway del 21 de diciembre, con «Current version of schema "public": 10» a las 23:00 UTC. Ninguna de las tres migraciones se aplicó nunca en la base compartida. Con `spring.flyway.out-of-order=true`, la que llegue después se aplica sin impedir el arranque, sea cual sea el orden de los merges. Sirve porque son independientes, ya que tocan tablas distintas. Cuando las tres ramas estén en `develop`, se puede volver a desactivar.
