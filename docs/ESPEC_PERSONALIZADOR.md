# Personaliza tu kit — Especificación funcional

13 nov 2026 · Ruta `/personaliza` (y embebido en el inicio) · Complementa `PLAN_PRODUCCION_START_IOT.md` y `docs/DISENO_FRONT.md` §4.5.

## 1. Qué es

El personalizador es la puerta de venta principal de Start IoT. El cliente elige qué quiere proteger, ve la **foto real** de su vehículo o espacio con los equipos encima, toca los que quiere y sale con un kit completo y compatible en el carrito, con su plan de rastreo y el precio claro.

**Principios (no negociables):**
1. **La experiencia del legacy es la base** (`legacy-html/Index/indexPersonaliza.html`): foto real del activo, piezas encima de los círculos, tocar para elegir, ⟳ para cambiar el GPS.
2. **Fotos reales, nunca ilustraciones.** Vehículos: fotos del legacy (Cloudinary). Casa y oficina: fotos reales con licencia de uso comercial.
3. **El catálogo viene de Dropi.** Lo que se muestra es lo que se puede despachar. El legacy fue solo el ejemplo.
4. **Un kit nunca queda incompleto ni incompatible.** El sistema impide combinaciones que no funcionan.
5. **Sin promesas que no cumplimos:** nada de "instalación incluida" ni funciones que el catálogo no tiene.
6. **El precio que ve el cliente se recalcula en el servidor** antes de cobrar.

## 2. Para qué activos

| Grupo | Activos | Qué se arma |
|---|---|---|
| Vehículos | Carro, Moto, Camión, Carga, Flotas | GPS + accesorios compatibles + plan de rastreo |
| Personal | Personas, Mascotas | GPS personal o collar + plan de rastreo |
| Espacios | Casa, Oficina o local | Control de acceso (electroimán con control remoto, teclado o tarjeta), cámaras y alarmas. Sin plan |

## 3. Etapas

### Etapa 1 · Arma tu kit (una sola pantalla)

| Zona | Comportamiento |
|---|---|
| Encabezado | "Personaliza tu kit" + "Toca los componentes que mejor se adapten a ti" + stepper de 4 pasos |
| Selector de activo | 9 botones con ícono: Carro, Moto, Camión, Carga, Flotas, Casa, Oficina o local, Personas, Mascotas. El elegido se resalta con el degradado de la marca. Queda en la URL (`?activo=carro`) |
| Mensaje | Una frase por activo, debajo del selector |
| Escenario | Foto del activo (1200 × 500 máx., radius 12, sombra). Encima, una **pieza** por equipo en la posición de su círculo |
| Pieza | Tarjeta de 168 × 208 con foto del producto, nombre (hasta 2 líneas), botón **i** (ficha) y, solo en el GPS, **⟳** (cambiar GPS) |
| Pieza elegida | Fondo con el degradado de la marca, texto blanco, salto de 300 ms y medalla dorada |
| Ficha | Escritorio: panel de 320 px a la derecha. Móvil: hoja inferior. Nombre, categoría, foto grande, descripción, características, precio y "Agregar al kit / Quitar del kit" |
| Barra de kit | Pegada al fondo de la pantalla. Izquierda: "Kit para Carro", total del kit × cantidad, interruptor TRACKING ON/OFF (no en espacios). Derecha: cantidad (−/+), Quitar, **Agregar kit** (verde, 56 px) |
| Sin productos | Si el activo no tiene equipos publicados: formulario de cotización (lead al CRM con origen `configurador_{activo}`) |
| Móvil (< 1024 px) | Foto arriba con puntos numerados de 44 px en las mismas posiciones; debajo, lista de piezas con miniatura, nombre, precio, ⟳ y botón de elegir |

Al agregar el kit: aparece "¡Excelente elección!" con "Ver mis kits" y "Armar otro kit", la selección se reinicia y el kit se guarda.

### Etapa 2 · Mis kits

- Chips con los activos que ya tienen kit.
- Una tarjeta por kit: ícono del activo, "2 kits para Carro", miniaturas de los equipos, rastreo sí/no, cantidad (−/+), subtotal y quitar.
- Botones: "Armar otro kit" (vuelve a la etapa 1) y "Siguiente: plan de rastreo".

### Etapa 3 · Plan de rastreo

- Solo si hay GPS con TRACKING ON. Si no, mensaje "no necesitas plan" y se sigue.
- 3 tarjetas: Start $20.000, Starter $25.000 y Enterprise $30.000 por GPS al mes, con su número de alertas. La sugerida lleva la etiqueta **Recomendado**.
- Duración: Demo, 3 meses, 6 meses, 1 año.
- Alertas del plan con casillas (todas activas por defecto).

### Etapa 4 · Resumen

- Izquierda: los kits y el plan elegido.
- Derecha:
  - Equipos.
  - Plan (precio × GPS × meses).
  - Envío incluido.
  - Total.
  - **Agregar al carrito** (ancho completo).
  - Nota: "Lo instalas tú o te conectamos con un técnico (costo aparte)".
- Al agregar: los kits pasan al carrito y la lista de kits se vacía.

## 4. Lógica

### 4.1 Qué piezas se muestran
1. **GPS del activo:** productos `categoria = GPS` cuyo campo `activos` incluye el activo.
2. **Orden de los GPS:** primero el que más accesorios admite sin pasarse del número de círculos de la foto. Así el kit inicial se ve completo. El botón ⟳ recorre la lista; ⟳ muestra "n de N".
3. **Accesorios:** los del activo que funcionan con el GPS mostrado.
   - **Compatibilidad en ambos sentidos:** el GPS lista al accesorio en `compatibles`, o el accesorio lista al GPS.
4. **Más accesorios que círculos:** se muestran los que caben y aparece "admite N accesorio(s) más: verlos en la tienda".
5. **Espacios:** productos `ACCESO`, `CAMARA` y `ALARMA` del espacio, primero los kits completos (mayor precio).

### 4.2 Selección
- Tocar una pieza la elige o la quita.
- **Elegir un accesorio elige también su GPS**, porque sin él no funciona.
- **Quitar el GPS quita sus accesorios.**
- **⟳ con el GPS elegido:** el nuevo GPS reemplaza al anterior y se quitan los accesorios que no funcionan con el nuevo.
- La selección se guarda por activo: cambiar de carro a moto no borra lo que se había elegido en carro.

### 4.3 Plan recomendado (reglas del legacy)
- GPS del plan = suma de los GPS de los kits con TRACKING ON × su cantidad.
- **Enterprise:** flotas, o más de 6 GPS.
- **Starter:** camión o carga con 4 a 6 GPS.
- **Start:** el resto.
- **Con varios kits** se recomienda el plan más alto que resulte entre ellos.

### 4.4 Precios
- **Equipos:** precio de venta del catálogo × cantidad de kits.
- **Plan:** mensualidad × GPS × meses.
- **En el carrito:** una línea de plan por activo con slug `plan-{start|starter|enterprise}-{activo}-{meses}` y cantidad = GPS. El backend (`Precios.java`) recalcula todo; el precio del front es informativo.

### 4.5 Persistencia
- Kits: `localStorage` `siot-kits-v1`, para que no se pierdan al recargar.
- Kit guardado para asesoría: `POST /api/kits` (tabla `kit_configurado`) devuelve un código `KIT-XXXXXX`.

## 5. Componentes (Angular)

| Componente | Archivo | Responsabilidad |
|---|---|---|
| `Personaliza` | `features/personaliza/personaliza.ts` y `.html` | Estado de las 4 etapas, reglas de selección, plan, carrito |
| `SioKitFoto` | `features/personaliza/kit-foto.ts` | Escenario: foto, piezas, puntos móviles, lista móvil |
| Datos y reglas | `features/personaliza/configurador.data.ts` | `ACTIVOS` (foto, mensaje, coordenadas), `PLANES`, `definirPlan`, `rastreadoresDe`, `accesoriosDe`, `equiposDeEspacio`, `funcionaCon` |
| `LeadForm` | `features/ecosistema/ecosistema.ts` | Cotización cuando no hay productos |
| `CartService` | `core/cart/cart.service.ts` | Carrito |
| `TiendaService` | `core/services/tienda.service.ts` | Catálogo de la API (con respaldo local) |

**Datos por activo:** `{ id, nombre, icono, grupo, mensaje, imagen, coords[] }`. `coords[0]` es el GPS; las siguientes, los accesorios en orden. Están en % del ancho y del alto de la foto.

## 6. Catálogo y backend

| Pieza | Detalle |
|---|---|
| Producto | `producto(slug, nombre, descripcion, categoria, activos, precio, costo, imagen, specs, compatibles, dropi_id, publicado)` |
| Categorías | `GPS`, `ACCESORIO`, `CAMARA`, `ACCESO`, `ALARMA`, `CORTE` |
| `activos` | CSV: `carro,moto,camion,carga,flotas,casa,negocio,personas,mascotas` |
| `compatibles` | CSV de slugs; se lee en ambos sentidos |
| API | `GET /api/tienda/productos` (solo publicados), `POST /api/kits`, `POST /api/pedidos` |
| Admin | `/admin/catalogo`: crear productos, editar precio, costo, foto, id Dropi y publicado |
| Dropi | Sincronización horaria del catálogo (nombre, foto, costo, stock) por `dropi_id`. Lo nuevo entra **sin publicar** hasta que el admin le asigne categoría, "dónde se usa" y compatibles |

**Regla operativa:** un producto aparece en el personalizador solo si está publicado y tiene categoría, activos y, si es accesorio, compatibles.

## 7. Estados y casos límite

| Caso | Comportamiento |
|---|---|
| API caída | Catálogo local de respaldo; el checkout revalida en el servidor |
| Activo sin GPS publicados | Formulario de cotización |
| Producto sin foto | Imagen neutra "Foto pronto" (`/img/sin-foto.svg`) |
| GPS sin accesorios compatibles | Solo la pieza del GPS |
| Nada elegido | "Agregar kit" deshabilitado |
| Kits sin GPS con rastreo | Etapa 3 informativa, sin plan |
| Precio cambió en Dropi | El total final lo da el servidor en el checkout |

## 8. Accesibilidad
- Piezas y puntos como `<button aria-pressed>`, con nombre accesible ("Elegir GPS VT08F").
- Foco visible y navegación con teclado.
- Ficha móvil como diálogo modal.
- `prefers-reduced-motion` desactiva el salto y la escala.
- Todo lo visual tiene equivalente en texto (lista móvil, resumen).

## 9. Plan de producción

| Fase | Fecha | Entrega | Estado |
|---|---|---|---|
| **P0 · Salida** | 9 dic 2026 | Etapas 1 a 4 con vehículos, personas y mascotas; casa y oficina con control de acceso o cotización; carrito → checkout Wompi | Hecho en código (commits 9ffb334, eb68dc0). Falta verificación con clientes |
| P0 · Catálogo | 9 dic 2026 | Productos reales de Dropi publicados con categoría, activos y compatibles; fotos de proveedor | **Pendiente:** token de Dropi y curaduría en `/admin/catalogo` |
| P0 · Precios | 9 dic 2026 | Confirmar costo y precio de venta de los kits de control de acceso (hoy son de referencia) | Pendiente (dueño del negocio) |
| P1 · Inicio | dic 2026 | Personalizador embebido en el inicio; al bajar, productos de la tienda | Pendiente |
| P1 · Plano | dic 2026 | PDF del kit (foto numerada + lista de materiales) para el instalador | Pendiente |
| P2 · Tu vehículo | ene 2027 | Marca, línea y año; medidas; puntos de instalación por modelo | Pendiente |
| P2 · Instalación | ene 2027 | Elegir técnico, ciudad y fecha; costo de instalación en el resumen | Pendiente (red de instaladores) |
| P3 · 3D | feb 2027 | Producto en 3D y vista explotada (`PLAN_EXPERIENCIA_INMERSIVA.md`) | Pendiente |

## 10. Criterios de aceptación (P0)
1. Un cliente arma un kit de carro (GPS + 2 accesorios), 2 kits, plan Start de 3 meses, y el total coincide en Resumen, carrito y checkout.
2. Elegir un accesorio sin GPS elige el GPS; cambiar de GPS nunca deja accesorios incompatibles.
3. Camión muestra por defecto un GPS cuyos accesorios caben en la foto.
4. Casa muestra los kits de control de acceso publicados o el formulario de cotización.
5. En móvil (390 px) todo se puede hacer sin desplazamiento lateral.
6. Pruebas automáticas: `configurador.data.spec.ts` (reglas) y `personaliza.spec.ts` (flujo completo hasta el carrito) en verde.
