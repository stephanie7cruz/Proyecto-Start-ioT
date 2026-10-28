# Start IoT — Tienda de dropshipping

Monorepo de la tienda online de Start IoT (Colombia, modelo sin inventario).

| Carpeta | Qué es | Origen |
|---|---|---|
| `frontend/` | Portal en Angular (landing de servicios + tienda) | `startiotesystem-cloud/e_commerce-front-end` (develop) |
| `backend/` | API en Spring Boot: productos, usuarios/JWT, pedidos, pagos, despacho | `Diana1Herrera/Backend-Start-ioT` (main) |
| `legacy-html/` | Portal HTML original; referencia para migrar la tienda a Angular | este repo, rama `Develop` |

## Flujo del pedido

```
Cliente → Angular (/tienda, /carrito, /checkout)
        → Backend Java: crea pedido PENDIENTE
        → Wompi checkout → webhook al backend → pedido PAGADO
        → Backend envía la orden a Dropi → DESPACHADO (guía de rastreo)
        → Backend hace POST a Apps Script → fila en Google Sheet (gestión rápida)
```

## Desarrollo local

Backend (Java 21, sin instalar base de datos: usa H2 en `backend/data/`):

```
cd backend
./mvnw spring-boot:run
```

Variables para producción: `DB_URL`, `DB_USER`, `DB_PASSWORD` (Postgres), `JWT_SECRET`, `CORS_ORIGINS`, `PORT`.

Frontend:

```
cd frontend
npm install
npm start
```
