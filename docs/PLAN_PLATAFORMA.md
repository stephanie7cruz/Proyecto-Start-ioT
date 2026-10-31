# Plan — Plataforma Start IoT (tienda + servicios + soluciones digitales)

> Fecha: 2026-10-31 · Mismo patrón operativo que AgentWallet (`PLAN_GCP_SERVERLESS.md`, `agentWallet-infra`).

## 1. Principios

1. **Postgres es la fuente de verdad.** Productos, clientes, pedidos, pagos, envíos y ganancias viven en Postgres.
2. **El CRM (Apps Script + Sheets) es una vista de seguimiento.** El backend le envía lo necesario por API; si el CRM falla, la venta no se pierde (se reintenta).
3. **El navegador solo habla con el backend Java.** Ninguna URL ni llave del CRM, Wompi o Dropi llega al front.
4. **Local igual a la nube:** Docker Compose con Postgres 16 real, mismas migraciones que staging y producción.

## 2. Arquitectura

```
                 ┌──────────────────────── Cloud Run (us-east4) ────────────────────────┐
Cliente ──► startiot.co ──► web (Angular SSR)                                           │
                 │              │ HTTPS                                                  │
                 │              ▼                                                        │
                 │         api.startiot.co (Spring Boot) ──► Neon Postgres (fuente de verdad)
                 │              │         │        │                                     │
                 └──────────────┼─────────┼────────┼─────────────────────────────────────┘
                                ▼         ▼        ▼
                             Wompi      Dropi    CRM Apps Script (seguimiento en Sheets)
                           (cobro)   (despacho)
```

## 3. Ambientes

| Ambiente | Rama | Base de datos | Dominio | Despliegue |
|---|---|---|---|---|
| `local` | cualquiera | Postgres 16 en Docker | `localhost:4200` / `:8080` | `docker compose up` |
| `staging` | `staging` | Neon `startiot-staging` | `staging.startiot.co`, `api.staging.startiot.co` | automático al hacer push |
| `production` | `production` | Neon `startiot-prod` | `startiot.co`, `api.startiot.co` | manual con aprobación |

Flujo de ramas igual a AgentWallet: `develop → staging → production`.
Wompi y Dropi usan **llaves de prueba** en local y staging, y **llaves reales** solo en producción.

## 4. Backend Java — qué se robustece

| Área | Hoy | Objetivo |
|---|---|---|
| Esquema | `ddl-auto=update` | **Flyway**: migraciones versionadas (`V1__...sql`), `ddl-auto=validate` |
| Dinero | `Double` | `BigDecimal` / `NUMERIC(14,2)` en COP |
| API | Entidades JPA expuestas, ciclos JSON | DTOs + validación (`spring-boot-starter-validation`) + manejador global de errores |
| Seguridad | `/usuarios/traer` público con hashes, JWT 0.9.1, secreto fijo | Roles `ADMIN` / `CLIENTE`, jjwt 0.12, secreto desde Secret Manager, `/admin/**` protegido |
| Salud | — | Actuator `/actuator/health` (sonda de Cloud Run) |
| Pruebas | — | JUnit + Testcontainers (Postgres real) en CI |
| Integraciones | — | Clientes Wompi, Dropi y CRM con **outbox** (reintentos) |

### Modelo de datos (Postgres)

```
producto      id, slug, tipo (FISICO|SERVICIO|DIGITAL), nombre, descripcion, categoria,
              precio_venta, costo_proveedor, proveedor, sku_proveedor, url_externa,
              estado (ACTIVO|PROXIMAMENTE|INACTIVO), imagenes jsonb
cliente       id, nombre, email, telefono, documento, ...
direccion     id, cliente_id, departamento, ciudad, direccion, indicaciones
pedido        id, codigo (PED-000123), cliente_id, direccion_id, estado, subtotal,
              costo_envio, total, creado_en
pedido_item   pedido_id, producto_id, cantidad, precio_unitario, costo_unitario
pago          pedido_id, proveedor (WOMPI|CONTRA_ENTREGA), referencia, estado,
              monto, comision, pagado_en
envio         pedido_id, transportadora, guia, estado, costo_real, entregado_en
gasto         fecha, tipo (PUBLICIDAD|MUESTRA|OTRO), monto, nota       -- para la ganancia real
crm_outbox    id, tipo_evento, payload jsonb, intentos, enviado_en, ultimo_error
```

**Ganancia por pedido** = total − costo de productos − envío real − comisión de pago.
**Ganancia del periodo** = suma de ganancias por pedido − gastos (publicidad, muestras).

Estados del pedido: `PENDIENTE_PAGO → PAGADO → ENVIADO_PROVEEDOR → EN_TRANSITO → ENTREGADO`
(con `CANCELADO` y `DEVUELTO`). Cada cambio de estado escribe un evento en `crm_outbox`.

### Integración con el CRM

- El backend envía al Apps Script, con la `apiKey` del servidor:
  - `crearLead` (cotizaciones de servicios) — **ya funciona**
  - `registrarPedido` y `actualizarPedido` (pedidos físicos: pago, entrega, ganancia) — **por crear en el CRM**
- El `doPost` del CRM hoy solo crea leads; se le agrega un campo `action` para enrutar.
- Envío desde `crm_outbox`: se intenta al confirmar la transacción y se reintenta en el tick.

## 5. Frontend Angular — estructura

```
/                      Inicio: Tienda · Servicios · Soluciones digitales
/tienda, /tienda/:cat, /producto/:slug, /carrito, /checkout, /pedido/:codigo (seguimiento)
/products, /billing    Servicios de automatización (YA EXISTEN, no se tocan salvo la conexión)
/soluciones            AgentWallet (enlace) · DriveFlow (Próximamente)
/cuenta, /admin        Pedidos, pagos, entregas, ganancias
```

Robustez: interceptor de errores y JWT, guards en `/cuenta` y `/admin`, rutas con carga diferida,
`environment.staging.ts`, SEO por ficha de producto (SSR ya está activo).

## 6. Despliegue en GCP (mismo patrón que AgentWallet)

| Pieza | Servicio | Costo esperado |
|---|---|---|
| `startiot-api` (Spring Boot) y `startiot-web` (Angular SSR) | Cloud Run, escala a cero, `us-east4` | $0 dentro de la capa gratis |
| Base de datos | Neon, un proyecto por ambiente, `aws-us-east-1` | $0 |
| Secretos (DB, JWT, CRM, Wompi, Dropi) | Secret Manager | ~$1–2 USD |
| Imágenes | Artifact Registry con limpieza (últimas 5) | ~$0 |
| Reintentos del outbox | Cloud Scheduler **cada hora** | ~$0 |
| CI/CD | GitHub Actions + Workload Identity Federation | $0 |
| Infraestructura | Terraform en `infra/` con `tf.sh <ambiente>` | — |

**Lección de AgentWallet:** el tick cada 15 min agotó las 100 CU-h de Neon en staging. Aquí el tick es cada hora
y el backend no hace pings a la base fuera de las peticiones reales.

**Capa gratis compartida:** si los proyectos de Start IoT usan la misma cuenta de facturación que AgentWallet,
comparten las cuotas gratis de Cloud Run. Conviene un presupuesto con alerta propio.

## 7. Ruta

| # | Paso | Quién |
|---|---|---|
| 0 | **Cerrar la fuga del CRM** (ver §8) | Tú despliegas el Apps Script |
| 1 | Docker Compose local (Postgres + api + web) y Flyway con el modelo de §4 | Yo |
| 2 | Seguridad, DTOs, health, pruebas con Testcontainers | Yo |
| 3 | Catálogo con `tipo` + `/tienda`, `/producto`, `/carrito`, `/soluciones` en Angular | Yo |
| 4 | Checkout Wompi (sandbox) + webhook firmado | Yo; tú das llaves de prueba |
| 5 | CRM: `registrarPedido` / `actualizarPedido` + outbox | Yo |
| 6 | `/admin`: pedidos, envíos, gastos, ganancias | Yo |
| 7 | Terraform + workflows; consolas GCP, Neon y DNS | Yo escribo, tú aplicas |
| 8 | Staging → pruebas de compra completas → producción | Juntos |
| 9 | Dropi: API si la cuenta la tiene; si no, carga manual desde `/admin` | Según la cuenta |

## 8. Hallazgos de seguridad

1. **`doGet?action=listarNegocios` del CRM no pide `apiKey`.** Cualquiera con la URL del Web App (que estuvo en el
   repo del front) puede descargar todos los negocios del CRM con datos de contacto. Arreglo: exigir la `apiKey`
   también en `doGet` para esa acción, y luego rotar `LANDING_API_KEY`.
2. La `apiKey` del CRM estuvo en `frontend/src/environments/*.ts` y en el historial de git: **rotarla**.
3. Este monorepo contiene el código del CRM y el ID del Sheet: debe vivir en un repo **privado**
   (`startiotesystem-cloud`), no en `stephanie7cruz/Proyecto-Start-ioT`, que es público.
