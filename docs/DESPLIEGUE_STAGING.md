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
- **Cabecera `X-Forwarded-For` en Cloud Run (comprobado el 22 dic en staging, por IPv4 y por IPv6).** Cloud Run junta todas las líneas que envía el cliente en una sola y añade la IP real al final. El backend cuenta ese último valor: IPv4 e IPv6 fueron dos visitantes con cupo propio, y el visitante agotado no consiguió cupo con 0, 1 o 2 líneas falsas. La regla `varias-cabeceras` del backend no se activa en Cloud Run; queda solo como defensa si se pone otro proxy delante.
- **Cupo global de Resend (aceptado).** Unas 100 solicitudes desde 4 IP agotan el día para todos, que reciben 503 hasta el día UTC siguiente. Hay que vigilarlo al activar en producción y, si hace falta, subir de plan.
- **Bloqueo del login de una cuenta (aceptado).** Con 10 fallos en 15 minutos, aunque vengan de IP distintas, ese correo recibe 429 incluso con la clave correcta, también la cuenta de administrador. Es lo que impide adivinar la clave rotando IP. Entrar con la clave correcta antes del tope borra los fallos de ese correo.

### Transición de leads (autorización de datos)
1. **Esta versión:** `/api/leads` rechaza `aceptaDatos` con cualquier valor distinto de `true`, pero acepta el lead sin el campo. Así no fallan la web publicada ni las pestañas abiertas antes del despliegue. Esos leads llegan al CRM sin `aceptaDatos`, igual que hoy.
2. **Cuando la web nueva lleve un día publicada:** `gcloud run services update startiot-api-staging --project startiot-staging --region us-central1 --update-env-vars=LEADS_EXIGIR_AUTORIZACION=true`. Desde entonces, un lead sin `aceptaDatos: true` recibe 400. Para revertir, quita la variable.
3. **En la versión siguiente:** cambia el valor por defecto de `leads.exigir-autorizacion` a `true`.

## Migraciones de ramas en paralelo (22 dic 2026)
`cat06` y `kit02` traen `V11__pedido_item_costo.sql`; el alta trae V12 y V13. Esta rama incluye esa misma V11, byte a byte, y **no** usa `out-of-order`. `MigracionesParalelasTest` lo comprueba en H2 y en PostgreSQL:
- la imagen de cat06 (V1–V11, sin `out-of-order`) arranca sobre una base de esta rama, porque ignora V12 y V13 como versiones futuras;
- esta rama sin rebase arranca sobre una base donde cat06 ya aplicó V11;
- staging hoy (V10) pasa a V11–V13, y la imagen publicada (V1–V10) vuelve a arrancar encima.

La base de staging está en V10. Los registros de Flyway del 22 dic lo confirman, y la prueba temporal usó H2 en memoria, así que no hay nada aplicado que reescribir. **Regla:** si cat06 cambia su V11 antes del merge, copia aquí la versión nueva; si no, Flyway detectará una suma de comprobación distinta. Las bases desechables donde se aplicaron V12 y V13 sin V11 (revisiones de fce7599 y 9e93dea) hay que recrearlas o revertirlas con `backend/ops/rollback-stg36.sql`, que solo vale en una base `stg36`.
