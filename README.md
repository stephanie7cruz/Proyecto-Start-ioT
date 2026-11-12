# Start IoT — Portal multimarca y tienda de dropshipping

Monorepo del portal de Start IoT (Colombia, modelo sin inventario). Planes: `PLAN_PRODUCCION_START_IOT.md` y `PLAN_EXPERIENCIA_INMERSIVA.md`.

| Carpeta | Qué es |
|---|---|
| `frontend/` | Angular 20 SSR: portal, tienda, checkout, seguimiento, legales, landings, admin (`/admin`) |
| `backend/` | Spring Boot 3.4 / Java 21: catálogo, pedidos, Wompi, Dropi, outbox al CRM, admin, medios. Flyway en `src/main/resources/db/migration` |
| `infra/terraform/` | GCP us-east4: Artifact Registry, Secret Manager, Cloud Run web + api, Scheduler, WIF para GitHub |
| `.github/workflows/` | `ci.yml` (pruebas + build + terraform validate) y `deploy.yml` (staging en `main`, prod manual) |
| `media-forge/` | Foto → profundidad / 3D (fal) → `/admin/medios` para aprobación humana |
| `docs/` | Diseño, planes y `sql/crm_ro.sql` (rol de solo lectura del CRM) |
| `repos/` (no versionado) | Clones locales de los repos relacionados: `crm` (canónico del CRM), `startai-forge`, `ms-ecommerce` |
| `legacy-html/` | Portal HTML original (referencia) |

## Flujo del pedido

```
/tienda o /personaliza → /carrito → /checkout
  → POST /api/pedidos: precios recalculados en el servidor, pedido PENDIENTE + pago + crm_outbox(registrarPedido)
  → Wompi Web Checkout (firma de integridad) → redirección a /pedido/SIO-XXXXXXXX
  → POST /api/pagos/wompi/eventos (checksum verificado, idempotente) → PAGADO + envío POR_DESPACHAR
  → tick (cada hora, también por Cloud Scheduler): orden en Dropi → DESPACHADO; outbox → CRM doPost(action)
  → /admin/despachos: guía manual si Dropi no está configurado
```

## Desarrollo local

```bash
cd backend && ./mvnw spring-boot:run          # H2 en backend/data/startiot-v2 (Flyway crea esquema y catálogo)
cd frontend && npm install && npm start       # http://localhost:4200
```

Admin local: arranca el backend con `ADMIN_EMAIL` y `ADMIN_PASSWORD` (≥ 10 caracteres) y entra en `/admin/ingresar`.
Valores locales en `backend/.env` (no se versiona). Sin llaves de Wompi el checkout crea el pedido y va directo a `/pedido`.

Pruebas: `cd backend && ./mvnw test` (compra completa con webhook firmado y admin) · `cd frontend && npx ng test --watch=false --browsers=ChromeHeadless` · `npm run check:tokens`.

## Variables (Secret Manager en Cloud Run)

| Variable | Para qué |
|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Postgres (Neon). `jdbc:postgresql://HOST/startiot?sslmode=require` |
| `JWT_SECRET` | ≥ 32 bytes |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Crea/actualiza el admin al arrancar |
| `INTERNAL_TOKEN` | Cabecera `X-Internal-Token` de Cloud Scheduler → `/internal/tick` |
| `CRM_URL`, `CRM_API_KEY` | Web App de Apps Script y su `LANDING_API_KEY` |
| `WOMPI_PUBLIC_KEY`, `WOMPI_INTEGRITY_SECRET`, `WOMPI_EVENTS_SECRET` | Llaves de Wompi (sandbox o producción) |
| `DROPI_BASE_URL`, `DROPI_TOKEN` (+ `DROPI_ORDERS_PATH`, `DROPI_AUTH_HEADER`) | API de Dropi; confirmar ruta y encabezado con el token de la tienda |
| `CORS_ORIGINS`, `WOMPI_REDIRECT_BASE` | Los pone Terraform desde `web_url` |

## Salida a producción (runbook)

1. **Seguridad**: desplegar el CRM corregido (`repos/crm`, rama `seguridad-pedidos-tienda`) con `clasp push && clasp deploy`, rotar `LANDING_API_KEY`, volver privados los repos.
2. **GCP**: `cd infra/terraform && terraform init -backend-config="bucket=<estado>" && terraform apply -var-file=staging.tfvars` (la primera vez falla el Scheduler hasta que exista una versión de `INTERNAL_TOKEN`: carga los secretos con `gcloud secrets versions add` y vuelve a aplicar).
3. **GitHub**: variables `GCP_PROJECT`, `WIF_PROVIDER`, `DEPLOYER_SA`, `API_URL` (salidas de Terraform) en los entornos `staging` y `prod` (este con aprobación requerida).
4. **Base**: Neon staging/prod; Flyway migra al arrancar. Luego `docs/sql/crm_ro.sql` y `DB_URL` JDBC en las Script Properties del CRM.
5. **Wompi**: URL de eventos `https://api.startiot.co/api/pagos/wompi/eventos`; compra de prueba en sandbox antes de llaves reales.
6. **Dominio**: `startiot.co` y `api.startiot.co` con mapeo de dominio o balanceador + NEG serverless.
7. **Legales**: completar NIT y domicilio en `frontend/src/app/features/legal/legal.ts` y revisión de abogado.
