# Start IoT · Plan: configurador como llave maestra + red de instaladores

> Somos la revolución del IoT. El cliente arma su solución sobre **su propia realidad** (su carro, su moto,
> su camión, su oficina), ve **cómo le queda y con qué medidas**, compra **todo el kit**, recibe **el plano de
> instalación** y Start IoT le asigna **un instalador calificado cerca**.

El configurador es el producto. La tienda, el plano y la red de instaladores salen de él.

---

## 1. Dirección de diseño (corrige lo que no gustó)

| Antes | Ahora |
|---|---|
| Oscuro "telemetría", HUDs y métricas falsas | **Blanco dominante.** Mucho aire, fotografía y 3D como protagonistas |
| Acentos rojo/magenta | **Sin rojo.** Navy Start IoT `#284170` como marca, un solo acento vivo (cian `#0E7490`) para lo interactivo. Rojo solo en errores |
| Componentes genéricos tipo dashboard | Componentes de producto: grandes, táctiles, con estados claros (seleccionado / compatible / incompatible) |
| Copy técnico y largo | **Copy directo, en segunda persona, verbos al frente** |

### Guía de copy

- Una idea por frase. Máximo 8 palabras en títulos.
- Verbo al frente en botones: **Arma tu kit**, **Ver cómo queda**, **Descargar plano**, **Agendar instalación**.
- Beneficio antes que especificación: "Apaga tu moto desde el celular", no "Relé 12V 40A con corte remoto".
- Cero relleno ("soluciones integrales", "de vanguardia", "ecosistema robusto").

| Lugar | Copy |
|---|---|
| Hero | **Somos la revolución del IoT.** Arma tu kit sobre tu propio vehículo, mira cómo queda y recíbelo con plano e instalador. · *Arma tu kit* · *Ver la tienda* |
| Selector de espacio | **¿Qué quieres proteger?** Carro · Moto · Camión · Oficina o local |
| Paso de equipos | **Elige qué quieres controlar.** Toca un punto del vehículo. |
| Resumen | **Así queda tu kit.** Precio, plano y fecha de instalación en un solo lugar. |
| Instalador | **Te instalamos donde estés.** Técnicos verificados y calificados por clientes reales. |
| Vacío / error | **Aún no hay equipos aquí.** Empieza por tocar una zona del vehículo. |

**Acción inmediata:** rehacer el kit de componentes en blanco antes de construir páginas. La vitrina `/kit` sirve para aprobar cada componente.

---

## 2. Configurador ("Personaliza tu kit")

### 2.1 Flujo

1. **Espacio**: Carro · Moto · Camión/flota · Oficina o local (control de acceso).
2. **Tu modelo**:
   - Vehículos: marca → línea → año. Si no está, se usa un **modelo genérico por tipo**, con medidas editables.
   - Espacios: plantilla (oficina, bodega, local, conjunto) o planta propia dibujada.
3. **Puntos de instalación**: el usuario toca una zona (tablero, motor, batería, tanque, puertas, cabina) y ve solo los equipos compatibles con ella.
4. **Cómo queda**:
   - Cada equipo aparece en su posición real, con cotas en mm.
   - Si el cableado aplica, se muestra su ruta.
   - Las incompatibilidades se advierten en tiempo real.
5. **Plan de servicio**: alertas, suscripción y plataforma. Hereda la lógica del legacy: Start, Starter y Enterprise según el número de GPS.
6. **Resumen + plano**:
   - Lista de materiales (BOM) completa: equipos, arneses, relés, fusibles, tornillería.
   - Precio y tiempo estimado de instalación.
   - **Plano PDF descargable**.
7. **Instalación**: elegir instalador cercano (o "lo instalo yo"), fecha y pago.

### 2.2 Niveles de detalle (de MVP a CAD)

| Nivel | Qué ve el usuario | Tecnología | Cuándo |
|---|---|---|---|
| **N1 · 2.5D** | Vista lateral o superior del vehículo (SVG por tipo), puntos tocables, equipos superpuestos con cotas | SVG + Angular (sin dependencias). Reutiliza las imágenes y coordenadas del legacy (`scriptPersonaliza.js`) | MVP |
| **N2 · 3D genérico** | Modelo 3D por tipo de vehículo que se puede girar; hotspots sobre zonas; equipos como modelos 3D pequeños; medidas generales del modelo | **`<model-viewer>`** de Google: web component con hotspots y medidas por CSS, liviano y con AR en el móvil | Fase 2 |
| **N3 · 3D por modelo** | El carro de **su** marca, línea y año, a escala real; equipos anclados a puntos definidos por un técnico; ruta de cableado | **angular-three (NGT 4.x, Angular 20+)** sobre Three.js para interacción completa: arrastrar, anclar, medir | Fase 3 |
| **N4 · Plano** | Plano técnico acotado: vistas, ubicación de cada equipo, ruta de cable, lista de materiales y notas del instalador | SVG generado desde los mismos datos → PDF (pdf-lib en el backend Java o en el navegador) | Desde el MVP (versión simple) |

**Control de acceso:** editor de planta 2D sobre **Konva.js**, que lista "seat maps and floor plans" entre sus casos de uso:
- El usuario dibuja o elige la planta.
- Coloca puertas, lectores, cerraduras y teclados.
- Asigna empleados con tipo de credencial: llave, tarjeta, huella o PIN.
- Sale la misma salida: lista de materiales + plano + instalador.

### 2.3 Datos que lo hacen posible (en Postgres)

- `vehiculo_modelo`: marca, línea, años, tipo, medidas (largo, ancho y alto en mm), archivo GLB, vista SVG, escala.
- `punto_instalacion`: modelo, zona, posición 3D/2D, normal, acceso, tiempo de instalación, notas técnicas.
- `compatibilidad`: equipo × zona × tipo de vehículo, con reglas (12 V/24 V, espacio libre, protocolos).
- `kit_configurado`: usuario, espacio, equipos con su posición, plan, lista de materiales y versión del plano.

### 2.4 Modelos 3D: de dónde salen

- **Genéricos por tipo** (sedán, SUV, pickup, moto urbana, moto de alto cilindraje, camión 2 ejes, tractocamión, van). Se compran en marketplaces (CGTrader, RenderHub, Fab) con licencia royalty-free comercial y **sin logos de marca**, para evitar problemas de marca registrada.
- **Por modelo** (fase 3): empezar con los 20 vehículos y 10 motos más vendidos en Colombia.
- **Preparación:** escala real, limpieza y compresión Draco/meshopt con `gltf-transform`. Se puede automatizar con **Blender + Blender MCP**: buscar e importar de Sketchfab y generar con Hyper3D Rodin.
- **Licencias:** verificar cada una. Algunas son solo editoriales y no sirven para uso comercial.

---

## 3. Red de instaladores (broker tipo Uber)

### 3.1 Actores y flujo

```
Cliente arma kit ─► Orden de instalación ─► Matching ─► Instalador acepta ─► Instala + evidencia ─► Cliente califica ─► Pago liberado
```

- **Instalador o taller**: registro con documento, RUT, certificaciones, fotos del taller, zona de cobertura, tipos de vehículo y servicios, tarifa base y agenda.
- **Verificación**: Start IoT aprueba (KYC básico) antes de publicar. Nivel **Verificado** y nivel **Certificado Start IoT** (con capacitación).
- **Matching**:
  - Distancia (PostGIS: `ST_DWithin` + `ST_Distance`), calificación, tasa de cumplimiento, especialidad y disponibilidad.
  - Puntaje ponderado.
  - Empieza **asistido** (Start IoT asigna) y pasa a **automático** cuando haya volumen.
- **Ejecución**:
  - El instalador recibe el **mismo plano** que el cliente.
  - Al terminar sube fotos y un checklist (equipo encendido, prueba de corte, prueba de GPS).
- **Calificación**: 1–5 estrellas + etiquetas (puntual, limpio, explicó bien). Las calificaciones solo pueden venir de servicios reales.
- **Pagos**:
  - El cliente paga en la plataforma.
  - El dinero se divide entre Start IoT (equipos + comisión) y el instalador (mano de obra).
  - **Mercado Pago Split Payments** está disponible en Colombia para marketplaces. Wompi queda por evaluar.
  - Liberar el pago tras la confirmación o tras 48 h sin reclamo.

### 3.2 Superficies

| Superficie | Para quién | Qué hace |
|---|---|---|
| Portal (Angular) | Cliente | Elegir instalador, agendar, seguir el servicio, calificar |
| Panel de instalador (Angular, móvil primero) | Instalador o taller | Recibir órdenes, aceptar o rechazar, ver plano, subir evidencia, ver pagos |
| Admin | Start IoT | Aprobar instaladores, asignar, resolver disputas, ver márgenes |
| App nativa | Instalador | Solo cuando haya volumen (fase 4). Antes, el panel web móvil basta |

---

## 4. Hoja de ruta

| Fase | Entrega | Resultado medible |
|---|---|---|
| **0 · Base visual** (1 semana) | Kit de componentes rehecho en blanco, copy nuevo, inicio y tienda | El usuario aprueba `/kit` e inicio |
| **1 · Configurador MVP (N1 + plano simple)** | Selector de espacio, vista 2.5D por tipo, puntos tocables, compatibilidad, lista de materiales, plano PDF, carrito | Un cliente arma un kit de carro o moto y descarga su plano |
| **2 · 3D genérico (N2) + control de acceso 2D** | `<model-viewer>` con 8 modelos genéricos y hotspots; editor Konva de planta | Rotar el vehículo y ver equipos ubicados; armar un kit de acceso |
| **3 · Red de instaladores MVP** | Registro y verificación, panel del instalador, asignación asistida, evidencia, calificación | Primeras 10 instalaciones ejecutadas por la red |
| **4 · Pagos divididos + matching automático** | Split payments, liberación por confirmación, puntaje automático | Pago al instalador sin intervención manual |
| **5 · 3D por modelo (N3)** | NGT, catálogo de los 30 modelos más vendidos, anclaje de equipos, ruta de cable | El cliente ve **su** vehículo con medidas reales |

---

## 5. Herramientas para Claude Code (MCP y skills)

| Herramienta | Para qué en este proyecto | Prioridad | Costo en RAM |
|---|---|---|---|
| **Playwright MCP** (`@playwright/mcp`, oficial de Microsoft) | Que yo vea y verifique cada pantalla con capturas a 375/768/1280 antes de entregártela | Alta | Bajo en modo headless |
| **Angular CLI MCP** (`npx @angular/cli mcp`, oficial) | Buenas prácticas y documentación de Angular 20, modernización de código | Alta | Bajo |
| **Skill frontend-design** (Anthropic) | Evitar el look genérico "hecho por IA" en los componentes | Alta | Ninguno |
| **Figma MCP** (ya disponible como conector, falta autenticar) | Si diseñas o apruebas en Figma, leo los frames directamente | Media | Ninguno local |
| **Context7 MCP** | Documentación al día de model-viewer, Three.js, NGT y Konva | Media | Bajo |
| **Blender MCP** | Preparar, escalar y optimizar los modelos 3D de vehículos (Sketchfab, Hyper3D) | Fase 2 | **Alto** (Blender abierto) |
| **Postgres MCP** | Diseñar y consultar el esquema de vehículos, kits e instaladores | Fase 3 | Bajo |

---

## 6. Riesgos y decisiones abiertas

- **Licencias de modelos 3D**: solo royalty-free comercial y sin logos. Presupuesto estimado por modelo genérico: USD 20–150.
- **Medidas reales por modelo**: no hay API pública fiable para Colombia. Se construye el catálogo propio, empezando por los modelos más vendidos.
- **Responsabilidad de la instalación**: términos claros entre Start IoT, el instalador y el cliente; garantía del equipo frente a garantía de mano de obra.
- **Pagos**: confirmar con Mercado Pago o Wompi las comisiones, la retención y la facturación electrónica de terceros (DIAN).
- **Rendimiento**: el 3D se carga solo en el configurador, de forma diferida (lazy), con un póster 2D mientras carga y modelos por debajo de 3 MB.
