# Start IoT — Mapa del portal, faltantes y route map a producción

11 nov 2026 · Cristian Mosquera · Versión editable: https://claude.ai/artifact/Wvpx67dZs5zQ3kXpCEAwB1

## 1. Resumen ejecutivo

El portal está a ~3 semanas de una primera venta real en producción: el diseño multimarca, el configurador 2.5D y el carrito existen; faltan checkout Wompi, despacho Dropi, el puente de pedidos al CRM, la infraestructura (Docker + Terraform + CI) y cerrar 3 hallazgos de seguridad.

Construido hoy (verificado en código):

- **Portal Angular 20 SSR** (`frontend/`): 5 marcas con tokens propios, header/footer por marca, 6 rutas reales y 20 rutas en estado *pendiente*.
- **Backend Spring Boot 3.4 / Java 21** (`backend/`): productos, usuarios JWT, pedidos, activos y puente al CRM (`/api/leads`, `/api/catalogo/servicios`). Sin pagos, sin despacho, sin migraciones.
- **CRM Apps Script** (`startiotesystem-cloud-CRM-Cotizacion_Start_A`, ~29 000 líneas): leads, cuentas, 9 documentos PDF, Admin Financiero, EventBus con crons de renovación y cobro. Solo recibe leads; no recibe pedidos ni lee Postgres.
- **Start AI Forge** (`startai-forge`): lazo PID de salud, agente desarrollador por issues, canary en Cloud Run, logs GCP y GA4, módulo Dropi, pauta Meta. Ya registra `start-iot-frontend` y `start-iot-backend` con `push = false` y sin URL de salud.
- **Planes previos**: `docs/PLAN_PLATAFORMA.md`, `docs/PLAN_CONFIGURADOR_Y_RED.md`, `docs/DISENO_FRONT.md`, referencia Stitch de 16 páginas.

**Arquitectura objetivo** (patrón AgentWallet): Cloud Run `startiot-web` (Angular SSR) + `startiot-api` (Spring Boot) en `us-east4`, Postgres como fuente de verdad, Wompi cobra, Dropi despacha, CRM Apps Script hace seguimiento y automatización, Forge mantiene en lazo cada hora.

**Regla de integración:** escrituras siempre por la API Java; Apps Script lee Postgres directo por JDBC con rol de solo lectura sobre vistas.

### Alcance decidido (16 nov 2026)

| Línea | Qué queda activo en el portal | Dónde vive la operación | En el CRM |
| --- | --- | --- | --- |
| Start IoT · seguridad electrónica | **Personaliza tu kit** + tienda (todo por Dropi) | `/admin` del portal (pedidos, despachos, pagos, catálogo) | Módulo **Tienda y líneas → Pedidos** (hoja `PedidosTienda` vía `crm_outbox`) y cotizaciones de seguridad en **Leads** (origen `configurador_*`) |
| Start AI · consultoría y venta de software | `/servicios`, `/products`, `/billing` (cotizador) | CRM (pipeline de 5 etapas, documentos, facturación) | **Pipeline**: único origen que pasa directo a negocio (`landing_saas` con empresa real) |
| AgentWallet | Solo **registro + código de referido** (`/soluciones/agentwallet#descuento`). La landing y la app son de AgentWallet | Proyecto aparte (`C:\Users\Thinkpad\Documents\ING Cristian Mosquera\AgentWallet`) | **Tienda y líneas → Registros** (tipo `referido`) |
| DriveFlow | Landing + **lista de espera** (en desarrollo) | Proyecto aparte | **Tienda y líneas → Registros** (tipo `lista_espera`) |

**Reglas:**
- El CRM es la capa de negocio; la operación diaria (admin) vive en el portal.
- El cliente tiene cuenta en el portal (`/cuenta`) para ver sus pedidos y en qué van.
- Ningún registro que no sea venta de software entra al CRM como proyecto.

## 2. Mapa por repositorio

| Repositorio | Rol | Estado | Decisión |
| --- | --- | --- | --- |
| `Dropshoping/Proyecto-Start-ioT` | Monorepo del portal | Activo (rama `portal-v2`) | **Canónico.** Mover a org privada `startiotesystem-cloud` |
| `FrontStart/e_commerce-front-end`, `Dropshoping/e_commerce-front-end` | Front original | Absorbido en `frontend/` | Archivar |
| `Dropshoping/Backend-Start-ioT` | Backend original | Absorbido en `backend/` | Archivar |
| `FrontStart/MS-ECOMMERCE` | API NestJS + Prisma | Paralelo, no usado | Congelar; portar `category`/`brand` a Flyway |
| `startiotesystem-cloud-CRM-Cotizacion_Start_A` | CRM Apps Script | Activo, más nuevo | **Canónico del CRM.** Borrar `Proyecto-Start-ioT/CRM/` |
| `startai-forge` | Harness de IA | Funcional local | Desplegar como Cloud Run Job |
| `PRODUCTO DRIVEFLOW` | Backend TS (6 servicios), móvil, firmware, diseño | Producto aparte | Solo landing + lista de espera ahora |
| `CotizadorStart` | — | Vacía | Ignorar |
| AgentWallet | App en GCP + `agentWallet-infra` | Producción | Reusar Terraform, WIF y ramas |

Rutas reales: `/`, `/servicios`, `/products`, `/billing`, `/personaliza`, `/carrito`, `/kit`. Pendientes: `/tienda`, `/tienda/:categoria`, `/producto/:slug`, `/checkout`, `/pedido/:codigo`, `/soluciones`, `/soluciones/agentwallet`, `/soluciones/driveflow`, `/nosotros`, `/contacto`, `/cuenta`, `/legal/*`, 404 y 7 vistas `/admin`.

## 3. Líneas de negocio, marcas y componentes

| Línea | Marca (brand / accent) | Tipografía y tema | Existe | Por crear |
| --- | --- | --- | --- | --- |
| Start IoT | `#284170` / `#943c7a` (plan: cian `#0E7490`, sin rojo) | Segoe UI, claro | Header/footer, kit UI, inicio, configurador fase 1, carrito | Hero con kit 3D, contador de kits, sección inversionistas, nosotros, contacto |
| Tienda | `#943c7a` / `#a517ba` | Segoe UI, claro | Product-card, modal, carrito | Tienda con filtros, ficha con visor 3D, checkout Wompi, seguimiento animado |
| Start AI | `#2563eb` / `#06b6d4`, vidrio | Segoe UI, radius 20 | servicios, products, billing | Propuesta → lead CRM, animación de agentes |
| AgentWallet | `#219ebc` / `#ffb703`, sólido | Roboto, radius 16 | Tokens, ruta | Landing "Maximiza": patrimonio que crece, 6 capacidades, 3 pasos, CTA con UTM |
| DriveFlow | `#3b82f6` / `#10b981`, siempre oscuro | Roboto 300 | Tokens, ruta, capturas | Landing + lista de espera; visor de moto 360° con dispositivo y vista explotada |

AgentWallet copy: **"Maximiza. El sistema de control financiero que te ayuda a hacer crecer tu patrimonio."**

Configurador multimarca: `/personaliza?linea=startiot|driveflow|agentwallet|start-ai` aplica la marca con `BrandService`.

## 4. Personaliza tu kit

Ver `PLAN_EXPERIENCIA_INMERSIVA.md` para la tecnología actualizada (fotos con profundidad, foto→3D, Gaussian splats).

| Nivel | Qué ve el usuario | Tecnología | Estado |
| --- | --- | --- | --- |
| N1 · 2.5D | Asistente de 5 pasos por necesidad: qué proteges (vehículos, casa, negocio) → qué quieres lograr → así queda (escena SVG propia con puntos) → plan e instalación → resumen, cotización y kit guardado | SVG + Angular | Hecho 12 nov (29113fb). Falta: elegir marca/línea/año, medidas en mm, plano PDF, instalador |
| N2 · 3D genérico | Rotar 360°, hotspots, AR | `<model-viewer>` / three.js | Por hacer |
| N2b · Explotado | Equipo que se abre en piezas | angular-three + Theatre.js | Por hacer |
| N3 · Tu vehículo | Marca/línea/año a escala, anclaje, cable | angular-three + tablas `vehiculo_modelo`, `punto_instalacion` | Por hacer |
| N4 · Plano | Plano acotado + BOM | SVG → PDF (pdf-lib) | Por hacer |
| Espacios | Puertas, lectores, electroimán, cono de cámara | Konva + 3D | Por hacer |

## 5. Harness de IA

**Forge (software):** medir salud → PID setpoint 0.90 → rama `forge/*` → CI → canary `/health` → commit/rollback. Ajustes pendientes en `config/forge.toml`:
1. `push = true`, `healthcheck_url` de web y API, `deploy_cmd` = workflow de staging.
2. `[gcp]` con el proyecto y servicios `startiot-web`, `startiot-api`.
3. `deploy/gcp-bootstrap.sh` + `deploy/harness/deploy.sh` (Cloud Run Job cada hora).
4. Secret `forge-github-token` fine-grained.
5. `forge-runner@` lector GA4 + `roles/logging.viewer` + `roles/run.viewer`.
6. Etapa `MVP`; producción exige etiqueta `forge:approved`.

**CRM Apps Script (negocio):**

| Agente | Entrada | Qué hace | Disparador |
| --- | --- | --- | --- |
| Envíos | `v_crm_envios` | Pedidos sin movimiento > 48 h, novedades, aviso WhatsApp/correo | Cada hora |
| Recibos y entregas | Pagos Wompi + evidencia | Concilia pago vs pedido vs entrega | Cada 6 h |
| Origen de clientes | UTM, `origenLead` | Atribución, CPL y CAC por canal | Diario |
| Campañas | Segmentos | Correos/WhatsApp por marca | Diario |
| Comunicaciones | Gmail + WhatsApp | Resume hilos, compromisos, tareas | Cada hora |
| Impuestos y costos | Pedidos, gastos, comisiones | IVA, retenciones, ganancia real, alertas DIAN | Diario + mensual |

Modelos: Gemini/Vertex para volumen, Claude API solo para redacción compleja. Las reglas tributarias se validan con el contador antes de activar alertas.

## 6. Faltantes priorizados

### P0 — sin esto no se sale
> Avance 12 nov 2026: hecho en código y con pruebas = [x]; lo que necesita cuentas, llaves o personas queda [ ] con la acción pendiente.
- [x] CRM: `listarNegocios` exige `apiKey` (comparación en tiempo constante). Rama `seguridad-pedidos-tienda` en el repo canónico. **Falta:** `clasp deploy` y rotar `LANDING_API_KEY`.
- [ ] Repos privados en `startiotesystem-cloud` (hoy público con CRM e ID del Sheet). **Acción manual en GitHub.**
- [x] Backend: `/usuarios/traer` eliminado, roles ADMIN/CLIENTE en el JWT, jjwt 0.12, secreto ≥ 32 bytes (Secret Manager vía Terraform).
- [x] Backend: Flyway V1/V2 (todas las tablas + `media_asset`, `kit_configurado`, vistas `v_crm_*`), `NUMERIC(14,2)`, `ddl-auto=validate`.
- [x] Backend: Actuator (health/probes), DTOs con validación, errores globales en JSON.
- [x] Checkout Wompi con firma de integridad + webhook con checksum, monto verificado e idempotente.
- [x] Front: `/tienda`, `/tienda/:categoria`, `/producto/:slug`, `/checkout`, `/pedido/:codigo` + interceptor JWT.
- [ ] Legal: términos, privacidad (Ley 1581), devoluciones y retracto **publicados**. **Falta:** NIT/domicilio y revisión de abogado.
- [ ] Infra: Dockerfiles, Terraform (validado), GitHub Actions + WIF **escritos**. **Falta:** `terraform apply`, Neon staging/prod, DNS.

### P1 — operación automatizada
- [x] Dropi automático al quedar PAGADO (tick + Cloud Scheduler) o manual desde `/admin/despachos`. **Falta:** confirmar API/token de Dropi.
- [x] CRM `doPost` con `action` (`registrarPedido` | `actualizarPedido`) desde `crm_outbox`, upsert por código en la hoja `PedidosTienda`.
- [x] Rol `crm_ro` (`docs/sql/crm_ro.sql`) + vistas `v_crm_*`. **Falta:** correrlo en Neon y poner `DB_URL` en el CRM.
- [ ] Agentes del CRM.
- [x] `/admin` (7 vistas + medios) con login y guard.
- [x] Configurador con catálogo real (API) y `kit_configurado` (Guardar mi kit). Equipos de seguridad electrónica: se cargan en /admin/catalogo (categorías ACCESO, CAMARA, ALARMA, CORTE); mientras no existan, el configurador los cotiza.
- [x] Landings de ecosistema (soluciones, AgentWallet "Maximiza", DriveFlow con lista de espera, nosotros, contacto).
- [ ] GA4 + Meta Pixel/CAPI con consentimiento.
- [ ] Forge en producción.
- [ ] Facturación electrónica DIAN por proveedor autorizado.
- [ ] Limpieza de repos.

### P1 — avance 16 nov 2026 (auditoría UI/UX + alcance por línea)

**Portal:**
- [x] Encabezado fijo en todo el portal con el logo real; arreglado el desborde en móvil.
- [x] Contraste AA del texto tenue.
- [x] Categorías de la tienda que no aparecían (error NG02953).
- [x] Personaliza más claro:
  - arranca en Carro, sin la portada sin acción;
  - instrucciones en 3 pasos;
  - precio en cada pieza y «Empieza aquí» en el GPS;
  - rastreo explicado en español;
  - el kit se registra en `kit_configurado` al pasar al carrito.
- [x] `/cuenta`:
  - registro e ingreso del cliente;
  - **Mis pedidos** con el estado de pago y envío.
  - Solo muestra pedidos hechos con la sesión (`pedido.cuenta_correo`, V5), porque aún no hay verificación de correo. Los pedidos de invitado se siguen con su código en `/pedido`.
- [x] AgentWallet: registro con el código de referido de Start IoT (`AGENTWALLET_CODIGO_REFERIDO`, por defecto `STARTIOT`) y enlace con UTM.
- [x] DriveFlow: la lista de espera usa la misma vía (`POST /api/registros`, tabla `registro_linea` V6, `crm_outbox` → `registrarContacto`).
- [x] Leads del portal sin la empresa «Persona natural» de relleno.

**CRM** (rama `fix/ux` del repo canónico):
- [x] Módulo **Tienda y líneas**: pedidos de la tienda y registros de AgentWallet y DriveFlow, con indicadores y filtros.
- [x] Abrir un negocio ya no le baja la etapa.
- [x] El aviso de borrador queda solo en Finanzas.
- [x] Personas naturales sin cuenta fusionada.
- [x] Solo `landing_saas` con empresa real pasa directo a negocio.
- [x] Filtro de origen en Leads.
- [x] Indicadores con los nombres de las etapas.

**Pendiente:**
- [ ] `clasp push` + `clasp deploy` del CRM. Va junto con el backend: la acción `registrarContacto` no existe en la versión publicada.
- [ ] Crear en AgentWallet el código `STARTIOT` (tabla `referral_codes`, ligado al usuario Start IoT) y confirmar el % de descuento (hoy es 10 % por defecto). Opcional: que el checkout de AgentWallet lea `?ref=`.
- [ ] Verificación de correo en el registro de clientes: así se pueden mostrar también los pedidos de invitado con el mismo correo.
- [ ] Rehacer `/servicios` (Start AI) con el sistema de diseño del portal: en móvil el titular se corta.
- [ ] Planes de rastreo: vencimientos y renovaciones visibles en el CRM.

### P2 — diferenciación
- [ ] Experiencia inmersiva (ver plan aparte).
- [ ] Red de instaladores y pagos divididos.
- [ ] Sección inversionistas con métricas reales.

## 7. Route map

| Bloque | Fechas | Hecho cuando |
| --- | --- | --- |
| 0 · Seguridad y repos | 12–15 nov 2026 | `listarNegocios` da 401 sin llave, llave rotada, repos privados |
| 1 · API robusta + staging | 16–22 nov | Flyway, roles, Actuator, Terraform, staging respondiendo, CI verde |
| 2 · Tienda + Wompi | 23–29 nov | Compra completa en sandbox con webhook firmado; legales publicados |
| 3 · Dropi + CRM + admin | 30 nov–6 dic | Pedido pagado → Dropi → CRM vía outbox; Apps Script lee `v_crm_*` |
| **Salida a producción** | **9 dic** | Llaves reales, dominio, 3 compras reales, Forge vigilando |
| 4 · Landings + agentes + inmersivo fase A | 10–23 dic | AgentWallet, DriveFlow, fotos con profundidad, agentes CRM |
| 5 · 3D (inmersivo fase B) | ene 2027 | Productos top en 3D, configurador N2, explotado |
| 6 · DriveFlow moto + escenas reales (fase C) | feb 2027 | Moto 360°, captura de puerta/fachada del usuario, red de instaladores MVP |

Si las llaves de Wompi o Dropi tardan, la salida pasa al 16 dic.

## 8. Integraciones y configuraciones

### Secretos

| Servicio | Variable | Origen |
| --- | --- | --- |
| startiot-api | `DB_URL`, `DB_USER`, `DB_PASSWORD` | Secret Manager |
| startiot-api | `JWT_SECRET` | Secret Manager |
| startiot-api | `CORS_ORIGINS` | Env |
| startiot-api | `CRM_URL`, `CRM_API_KEY` | Secret Manager |
| startiot-api | `WOMPI_PUBLIC_KEY`, `WOMPI_PRIVATE_KEY`, `WOMPI_INTEGRITY_SECRET`, `WOMPI_EVENTS_SECRET`, `WOMPI_BASE_URL` | Secret Manager |
| startiot-api | `DROPI_TOKEN`, `DROPI_BASE_URL` | Secret Manager |
| startiot-web | `apiUrl` | Build |
| CRM | `LANDING_API_KEY`, `DB_URL` (JDBC solo lectura), credenciales Vertex, `WHATSAPP_TOKEN` | Script Properties |
| Forge | `forge-github-token` | Secret Manager |

### GCP (us-east4)

```bash
gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com cloudscheduler.googleapis.com iamcredentials.googleapis.com
gcloud artifacts repositories create startiot --repository-format=docker --location=us-east4
printf '%s' "$JWT_SECRET" | gcloud secrets create startiot-jwt --data-file=-
gcloud run deploy startiot-api --image us-east4-docker.pkg.dev/$PROJECT_ID/startiot/api:$SHA \
  --region us-east4 --min-instances 0 --max-instances 3 --memory 1Gi --cpu-boost \
  --set-secrets DB_URL=startiot-db-url:latest,JWT_SECRET=startiot-jwt:latest,CRM_API_KEY=startiot-crm-key:latest,WOMPI_PRIVATE_KEY=startiot-wompi-prv:latest \
  --set-env-vars CORS_ORIGINS=https://startiot.co --allow-unauthenticated
gcloud run deploy startiot-web --image us-east4-docker.pkg.dev/$PROJECT_ID/startiot/web:$SHA \
  --region us-east4 --min-instances 0 --port 4000 --allow-unauthenticated
gcloud scheduler jobs create http startiot-outbox --schedule "0 * * * *" --location us-east4 \
  --uri https://api.startiot.co/internal/outbox/tick --oidc-service-account-email scheduler@$PROJECT_ID.iam.gserviceaccount.com
```

Dominio con balanceador HTTPS + NEG serverless. `--cpu-boost` y `lazy-initialization` en perfil prod. Presupuesto con alerta propio.

### Postgres → Apps Script (lectura)

```sql
CREATE ROLE crm_ro LOGIN PASSWORD '***';
GRANT USAGE ON SCHEMA public TO crm_ro;
CREATE VIEW v_crm_pedidos AS SELECT p.codigo, p.estado, p.total, p.creado_en, c.nombre, c.email, c.telefono FROM pedido p JOIN cliente c ON c.id = p.cliente_id;
CREATE VIEW v_crm_envios AS SELECT p.codigo, e.transportadora, e.guia, e.estado, e.entregado_en FROM envio e JOIN pedido p ON p.id = e.pedido_id;
GRANT SELECT ON v_crm_pedidos, v_crm_envios TO crm_ro;
```

```javascript
// Script Property DB_URL = jdbc:postgresql://HOST:5432/startiot?user=crm_ro&password=***&ssl=true
function pg_() { return Jdbc.getConnection(PropertiesService.getScriptProperties().getProperty('DB_URL')); }
function enviosSinMovimiento() {
  const conn = pg_(); const st = conn.prepareStatement("SELECT codigo, guia, estado FROM v_crm_envios WHERE estado <> 'ENTREGADO'");
  const rs = st.executeQuery(); const out = [];
  while (rs.next()) out.push([rs.getString(1), rs.getString(2), rs.getString(3)]);
  rs.close(); st.close(); conn.close(); return out;
}
```

Formato `jdbc:postgresql://`, puerto explícito, `ssl=true` (no `sslmode`). Si Neon exige SNI: `options=endpoint%3D<id>`.

### API → CRM
`doPost` con `switch (body.action)`; el backend escribe cada cambio en `crm_outbox` en la misma transacción; el CRM es idempotente por `codigo`.

### Wompi
- Firma de integridad: `SHA256(referencia + montoEnCentavos + "COP" + WOMPI_INTEGRITY_SECRET)`.
- Webhook `POST /api/pagos/wompi/eventos`: `SHA256(valores de signature.properties + timestamp + WOMPI_EVENTS_SECRET)` == `signature.checksum`.

## 9. Decisiones pendientes
- [ ] Proyecto GCP (predeterminado: nuevo `startiot-prod`, mismo Terraform).
- [ ] Neon o Cloud SQL (predeterminado: Neon).
- [ ] ¿Dropi con API?
- [ ] Llaves Wompi prueba/producción.
- [ ] DNS de `startiot.co`.
- [ ] Equipo con acceso al repo privado.
- [ ] Manuales de marca por línea.
- [ ] CAD o fotos con medidas de los equipos propios.

Skills, MCP y herramientas: ver `PLAN_EXPERIENCIA_INMERSIVA.md` §6.
