# Diseño del front — Portal Start IoT

Un portal Angular, cinco marcas. La ruta define la marca (`data-brand` en `<html>`); la marca define los tokens; los componentes solo leen tokens semánticos.

---

## 1. Tokens

### 1.1 Primitivos por marca

| Marca | Prefijo | Colores |
|---|---|---|
| Neutros | `--n-*` | white #ffffff · slate-50 #f8fafc · slate-100 #f1f5f9 · slate-200 #e2e8f0 · slate-400 #94a3b8 · slate-500 #64748b · slate-700 #334155 · slate-800 #1e293b · slate-900 #0f172a |
| Start IoT / Tienda | `--si-*` | navy-975 #0d1030 · navy-950 #15193e · navy-850 #1e3359 · navy-800 #284170 · indigo-800 #2d3262 · magenta-600 #943c7a · magenta-700 #7b325f · magenta-200 #e9c6de · purple-500 #a517ba · purple-800 #5f1782 · lilac-50 #f8f5fa · lilac-100 #efe7f3 |
| Start AI | `--sa-*` | blue-500 #3b82f6 · blue-600 #2563eb · blue-700 #1d4ed8 · sky-500 #0ea5e9 · cyan-500 #06b6d4 · cyan-400 #22d3ee |
| AgentWallet | `--aw-*` | sky #8ecae6 · teal #219ebc · navy #023047 · amber #ffb703 · orange #fb8500 · mist-50 #f3f9fc · mist-100 #e1f0f7 · mist-200 #d3e6ef · slate #4a6878 · container #d9eef7 |
| DriveFlow | `--df-*` | blue-300 #60a5fa · blue-400 #3b82f6 · blue-500 #2563eb · cyan #0ea5e9 · slate-950 #020617 · slate-900 #0f172a · slate-800 #1e293b · slate-400 #94a3b8 · green #10b981 · amber #f59e0b · red #ef4444 |

### 1.2 Semánticos (lo único que usan los componentes)

| Grupo | Tokens |
|---|---|
| Marca | `--color-brand` · `--color-brand-strong` · `--color-brand-soft` · `--color-brand-fg` · `--color-accent` · `--color-accent-fg` · `--color-on-brand` |
| Superficies | `--surface-base` · `--surface-card` · `--surface-raised` · `--surface-hero` |
| Texto | `--text-primary` · `--text-muted` · `--text-inverse` |
| Bordes | `--border-subtle` · `--border-strong` |
| Estado | `--color-success` · `--color-warning` · `--color-danger` |
| Degradados | `--gradient-brand` · `--gradient-accent` · `--gradient-hero` |
| Tipografía | `--font-family-base` · `--font-family-display` |
| Forma | `--radius-control` · `--radius-card` · `--radius-nav` · `--shadow-card` · `--shadow-hover` |

`--color-brand-fg` es la marca usada como texto, ícono, subrayado o enlace activo. En oscuro siempre es un tono claro.

### 1.3 Escalas comunes

| Escala | Valores |
|---|---|
| Espacio | 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 px (`--space-1` … `--space-9`) |
| Texto | 12 · 14 · 16 · 20 · 24 · 32 · 44 px (`--font-xs` … `--font-3xl`) |
| Peso | 400 · 500 · 600 · 700 |
| Movimiento | 150 ms · 300 ms · `cubic-bezier(.4,0,.2,1)` |
| Contenedor | 1200 px, gutter 16 px móvil / 24 px escritorio |
| Breakpoints | 576 · 768 · 992 · 1200 px |

### 1.4 Valores por marca

| Token | Start IoT | Tienda | Start AI | AgentWallet | DriveFlow |
|---|---|---|---|---|---|
| brand | #284170 | #943c7a | #2563eb | #219ebc | #3b82f6 |
| brand-strong | #15193e | #7b325f | #1d4ed8 | #023047 | #2563eb |
| accent | #943c7a | #a517ba | #06b6d4 | #ffb703 | #10b981 |
| brand-fg claro | #284170 | #943c7a | #2563eb | #023047 | — |
| brand-fg oscuro | #e9c6de | #e9c6de | #60a5fa | #8ecae6 | #60a5fa |
| on-brand | #ffffff | #ffffff | #ffffff | #ffffff (sobre accent: #023047) | #ffffff |
| gradient-brand | #284170 → #943c7a | #284170 → #943c7a | #2563eb → #0ea5e9 | sólido #023047 | #2563eb → #0ea5e9 |
| gradient-accent | — | #a517ba → #5f1782 | #06b6d4 → #22d3ee | sólido #ffb703 | — |
| surface-base claro | #f8fafc | #f8f5fa | #f8fafc | #f3f9fc | #020617 |
| surface-card claro | #ffffff | #ffffff | #ffffff | #ffffff | #0f172a |
| surface-raised claro | #f1f5f9 | #efe7f3 | #f1f5f9 | #e1f0f7 | #1e293b |
| surface-base oscuro | #0d1030 | #0d1030 | #0f172a | #011c2a | #020617 |
| surface-card oscuro | #15193e | #15193e | #1e293b | #023047 | #0f172a |
| surface-hero | #15193e | #15193e → #5f1782 | #1d4ed8 → #06b6d4 | #023047 | #020617 + rejilla |
| text-primary claro | #1e293b | #15193e | #1e293b | #023047 | #ffffff |
| text-muted claro | #64748b | #64748b | #64748b | #4a6878 | #94a3b8 |
| font-base | Segoe UI | Segoe UI | Segoe UI | Roboto | Roboto |
| font-display | Segoe UI 700 | Segoe UI 700 | Segoe UI 700 | Roboto 700 | Roboto 300, tracking .3em |
| radius-control | 8 | 8 | 12 | 8 | 10 |
| radius-card | 12 | 8 | 20 | 16 | 16 |
| radius-nav | 40 | 40 | 0 | 0 | 0 |
| shadow-card | 0 4px 12px rgb(0 0 0/.08) | 0 4px 8px rgb(0 0 0/.10) | 0 10px 25px rgb(0 0 0/.05) | 0 1px 3px rgb(2 48 71/.11), 0 6px 16px rgb(2 48 71/.10) | 0 4px 16px rgb(2 6 23/.5) |
| vidrio (blur) | no | no | sí | no | no |
| tema | claro / oscuro | claro / oscuro | claro / oscuro | claro / oscuro | siempre oscuro |

---

## 2. Estructura común

### 2.1 Header

| Marca | Diseño |
|---|---|
| Start IoT / Tienda | Top-bar 36 px con `gradient-brand`, texto blanco 14 px 700 y redes a la derecha. Debajo, nav flotante: 90 % de ancho, centrado, fondo blanco, `radius-nav` 40, sombra 0 4px 12px rgb(0 0 0/.1). Logo 50 px alto. Enlaces 16 px 600 en navy-950; activo con subrayado 2 px `brand-fg`. A la derecha: carrito con contador (pill magenta) y cuenta |
| Start AI | Header original de la landing: barra completa, logo Start AI, enlaces por fragmento y botón de propuesta |
| AgentWallet | Barra blanca 64 px, borde inferior mist-200, logo AgentWallet, CTA amarillo "Probar gratis" |
| DriveFlow | Barra transparente sobre slate-950, logo D/F con brillo azul y "DRIVEFLOW" Roboto 300 |

Enlaces del portal (Start IoT): Tienda · Servicios · Soluciones · Nosotros · Contacto. Un solo menú.
Móvil (<992 px): logo + carrito + botón hamburguesa; menú a pantalla completa con `surface-card`.

### 2.2 Footer

Fondo `surface-hero`, texto `on-brand`. 4 columnas en escritorio (marca, negocios, ayuda, contacto), 1 en móvil. Logos de pago (Visa, Mastercard, PSE, Nequi) en la tienda.

### 2.3 Ritmo de página

- Sección: padding vertical 96 px escritorio / 64 px móvil.
- Sección alterna: `surface-raised`.
- Título de sección: eyebrow 12 px 700 mayúsculas tracking .08em `brand-fg` en su propia línea; h2 32 px 700 `text-primary`; subrayado 48×4 px `gradient-brand`; subtítulo 16 px `text-muted`, máx. 640 px.
- Rejillas: 4 columnas ≥1200, 3 ≥992, 2 ≥576, 1 en móvil. Nunca filas incompletas: 6 elementos = 3 columnas; 4 elementos = 4 o 2.

---

## 3. Componentes

| Componente | Especificación |
|---|---|
| Botón primario | Alto 48 px, padding 0 24 px, `radius-control`, `gradient-brand`, texto `on-brand` 16 px 600. Hover: sube 2 px + `shadow-hover` |
| Botón acento | Igual, con `gradient-accent` (Tienda: morado legacy; AgentWallet: amarillo con texto #023047) |
| Botón outline | Borde 2 px `brand`, texto `brand-fg`, fondo transparente |
| Botón ghost | Sin borde, texto `brand-fg`, fondo `brand` 8 % en hover |
| Badge | Alto 24 px, padding 0 10 px, pill, 12 px 700, fondo color 12 %, texto en su tono |
| Card | `surface-card`, borde 1 px `border-subtle`, `radius-card`, `shadow-card`, padding 24 px |
| Hero | Alto mín. 560 px escritorio / 480 móvil, `surface-hero`, 2 columnas (texto 7/12, media 5/12). Título 44 px 700 `font-display`, subtítulo 20 px a 80 % de opacidad, CTAs a 32 px |
| Puerta de negocio | Card con `data-brand` propio: franja superior 6 px `gradient-brand`, logo 40 px, título 20 px 700, texto 16 px, 3 puntos con check `brand-fg`, CTA outline al pie. Hover: sube 4 px |
| Feature | Ícono 48×48 en cuadro `radius-control` con fondo `brand` 10 % e ícono `brand-fg` 20 px; título 18 px 600; texto 15 px `text-muted` |
| Tarjeta de producto | Imagen 1:1 sobre `surface-raised` con `object-fit: contain`, padding 16; nombre 16 px 600 en 2 líneas máx.; chips de activo 12 px; precio 20 px 700 `brand-fg`; botón acento a lo ancho |
| Cantidad | 3 piezas de 40 px: −, número, +; borde `border-subtle`, pill |
| Stepper | Círculos 32 px numerados unidos por línea 2 px; hecho `gradient-brand` con check; actual borde 2 px `brand`; pendiente `border-strong` |
| Campo | Label 14 px 600; input 48 px, `radius-control`, borde 1 px `border-strong`, foco anillo 3 px `brand` 30 %; error 13 px `danger` |
| Toast | Abajo centro, `surface-inverse`, texto blanco 15 px, `radius-control`, 3 s |
| Skeleton | `surface-raised` con brillo animado 1.2 s |
| Interruptor | 64×32 px; ON `brand` con texto "TRACKING ON"; OFF `border-strong` |
| Tarjeta de opción | Card seleccionable: borde 2 px `brand` + fondo `brand` 5 % cuando está activa; radio oculto |

---

## 4. Páginas

### 4.1 Inicio — `/` · Start IoT · prerender

| Orden | Sección | Diseño |
|---|---|---|
| 1 | Hero | `surface-hero` navy-950. Izquierda: eyebrow "Start IoT System", título "Tecnología que protege, automatiza y te ayuda a crecer", subtítulo, botones "Ir a la tienda" (acento) y "Automatizar mi negocio" (hero outline). Derecha: 3 tarjetas apiladas (Rastreo 24/7, Agentes de IA, Finanzas claras), cada una con borde izquierdo 4 px del color de su marca |
| 2 | ¿Qué necesitas hoy? | 4 puertas: Tienda, Automatización con IA, AgentWallet, DriveFlow (badge "Próximamente"). 4 columnas / 2 / 1 |
| 3 | Lo más buscado | Bloque Tienda. 4 tarjetas de producto + botón outline "Ver toda la tienda" |
| 4 | Compra con tranquilidad | Fondo `surface-raised`. 4 features: envío a toda Colombia, garantía, pago contra entrega, soporte |
| 5 | Banda final | Card ancho completo `gradient-brand`, radius 20, padding 48: "¿No sabes por dónde empezar?" + "Arma tu kit" y "Hablar con un asesor" |

### 4.2 Servicios — `/servicios`, `/products`, `/billing` · Start AI · prerender

Diseño original de la landing Start AI, sin cambios.

| Página | Secciones |
|---|---|
| `/servicios` | Hero · Cómo funciona · Metodología · Servicios · Testimonios · CTA de propuesta |
| `/products` | Catálogo de servicios con filtros y modal de detalle |
| `/billing` | Resumen de la propuesta y formulario de contacto |

El enlace activo del header se calcula por sección visible: uno a la vez.

### 4.3 Tienda — `/tienda`, `/tienda/:categoria` · Tienda · prerender

| Orden | Sección | Diseño |
|---|---|---|
| 1 | Cabecera | 240 px, `surface-hero` navy → morado. Breadcrumb, título de la categoría 32 px, conteo de productos |
| 2 | Filtros | Barra pegajosa bajo el header, `surface-card`, `shadow-card`. Buscador 48 px; chips de categoría (GPS, Cámaras, Accesorios); chips de activo con ícono (Carro, Moto, Camión, Carga, Flotas, Personas, Mascotas); orden en `<select>`. Chip activo: `gradient-accent` y texto blanco |
| 3 | Rejilla | Tarjetas de producto, 4/3/2/1 columnas, separación 24 px |
| 4 | Banda | "¿No sabes cuál elegir?" → Arma tu kit |

Fondo de página lila #f8f5fa. Sin resultados: ícono, "No encontramos productos" y "Limpiar filtros".

### 4.4 Producto — `/producto/:slug` · Tienda · prerender

| Orden | Sección | Diseño |
|---|---|---|
| 1 | Breadcrumb | Tienda › Categoría › Producto |
| 2 | Ficha | 2 columnas 6/6. Izquierda: imagen 1:1 en card `surface-raised`. Derecha: badge de categoría, nombre 32 px 700, chips de activos, precio 32 px 700 `brand-fg`, "Envío gratis desde $300.000", cantidad + "Agregar al carrito" (acento, 56 px), descripción |
| 3 | Especificaciones | Tabla de 2 columnas con filas alternas `surface-raised` |
| 4 | Accesorios compatibles | Rejilla de tarjetas de producto |
| 5 | También te sirve | 2 puertas: plan de rastreo y Start AI |

### 4.5 Configurador de vehículo — `/personaliza` · Tienda · prerender + interacción en cliente

El cliente ve su vehículo con los componentes encima, los toca y entiende qué hace cada uno.

**Paso 1 — Arma tu kit**

| Zona | Diseño |
|---|---|
| Encabezado | "Personaliza tu kit" 32 px + "Toca los componentes que mejor se adapten a ti" + stepper de 4 pasos |
| Selector de activo | 7 chips de 48 px con ícono y nombre: Carro, Moto, Camión, Carga, Flotas, Personas, Mascotas. Activo: `gradient-brand` |
| Mensaje | Una línea por activo, 18 px `text-muted`, centrada (ej. Carro: "Protege a tu familia y tu inversión: ubica, rastrea y controla en tiempo real") |
| Escenario | Imagen del activo, ancho máx. 1200 px, alto máx. 500 px, radius 12, sombra 0 4px 8px rgb(0 0 0/.2). Encima, piezas en posición absoluta (%). Pieza: card 168×208 px, blanca, radius 8; miniatura 120 px sobre `surface-raised`; nombre 15 px 600 centrado; acciones abajo: "i" (ver ficha) y, solo en el GPS, "⟳" (cambiar GPS). Hover: escala 1.05 |
| Pieza elegida | Fondo `gradient-brand` (#284170 → #943c7a), texto blanco, salto de 300 ms, medalla 32 px `warning` arriba a la derecha |
| Ficha de pieza | Panel 320 px a la derecha del escenario (escritorio) u hoja inferior (móvil): nombre, descripción, especificaciones, precio |
| Barra de kit | Pegada al fondo de la pantalla, `surface-card`, `shadow-card`, 2 zonas. Izquierda: "Kit para Carro", total 32 px 700 `brand-fg`, interruptor TRACKING ON/OFF. Derecha: cantidad de kits, "Quitar" (ghost) y "Agregar kit" (botón `success`, 56 px) |

Posiciones de las piezas (top %, left %); la primera es el GPS:

| Activo | Piezas |
|---|---|
| Carro | (50, 3) (50, 80) (3, 80) (0, 1) |
| Moto | (2, 13) (49, 6) |
| Camión | (50, 2) (50, 20) (50, 80) (50, 50) (0, 80) (0, 1) |
| Carga | (1, 80) (50, 40) (50, 20) (50, 0) (0, 1) (60, 20) |
| Flotas | (5, 75) (50, 5) (0, 20) (50, 80) (1, 5) (50, 20) |
| Personas | (25, 80) |
| Mascotas | (1, 80) |

Móvil (<768 px): la imagen arriba con puntos numerados de 44 px en las mismas posiciones; debajo, la lista de piezas con miniatura, nombre, precio y check. Tocar un punto o una fila abre la ficha.

Reglas: el GPS se elige entre los del activo; los accesorios mostrados son los compatibles con ese GPS.

**Paso 2 — Mis kits**
Una card por kit: ícono del activo, "2 kits para Carro", miniaturas de GPS y accesorios, cantidad, subtotal y quitar. Chips arriba con los activos que ya tienen kit.

**Paso 3 — Plan de rastreo**
3 tarjetas de opción en fila (1 columna en móvil):

| Plan | Precio por GPS al mes | Alertas |
|---|---|---|
| Start | $20.000 | 7: SOS, geocerca, velocidad, bloqueo de motor, distancia recorrida, paradas, encendido/apagado |
| Starter | $25.000 | 12: las de Start + entrega de pedidos, desconexión de batería, velocidad en geocerca, fuera de horario, ingreso y salida de geocerca |
| Enterprise | $30.000 | 23: las de Starter + conducción brusca, mantenimiento, exceso de velocidad, fuera de ruta, equipo sin reportar, anti-jamming, ralentí, enganche del planchón, accesorios y sensores, distancia entre vehículos |

Plan sugerido marcado con badge "Recomendado": Start si son menos de 3 GPS en carro o moto; Starter de 4 a 6 GPS en camión o carga; Enterprise con más de 6 GPS o en flotas.
Debajo: duración en chips (Demo, 3 meses, 6 meses, 1 año) y lista de alertas del plan con checkboxes.

**Paso 4 — Resumen**
2 columnas: kits y plan a la izquierda; a la derecha, card con equipos, plan (precio × GPS × kits × meses), total 32 px y "Agregar al carrito" (acento, ancho completo).

### 4.6 Carrito — `/carrito` · Tienda · cliente

2 columnas 8/4. Izquierda: filas con imagen 80 px, nombre, tipo (equipo o plan), cantidad, subtotal y quitar; separadas por `border-subtle`. Derecha: resumen pegajoso (subtotal, envío $15.000 o "Gratis" desde $300.000, total 24 px 700, "Ir a pagar"). Logos de pago debajo. Vacío: ícono de carrito, "Tu carrito está vacío", "Ir a la tienda" y "Arma tu kit".

### 4.7 Checkout — `/checkout` · Tienda · cliente

Stepper arriba; 2 columnas 8/4 con resumen a la derecha.

| Paso | Campos |
|---|---|
| 1 Tus datos | Nombre, cédula, correo, celular |
| 2 Envío | Departamento, ciudad, dirección, indicaciones |
| 3 Pago | Tarjetas de opción: Contra entrega · Wompi (tarjeta, PSE, Nequi) |

Botones "Atrás" (ghost) y "Continuar" (primario) al pie de cada paso. Confirmar lleva a `/pedido/:codigo`.

### 4.8 Seguimiento — `/pedido/:codigo` · Tienda · cliente

Card principal: código 24 px, fecha, badge de estado. Línea de tiempo vertical: Recibido → Confirmado → Despachado → En camino → Entregado; hecho `success` con check, actual `brand-fg` con pulso, pendiente `border-strong`. Debajo, productos y totales. Botón outline "Ayuda por WhatsApp".

### 4.9 Soluciones — `/soluciones` · Start IoT · prerender

Hero corto 320 px. Dos puertas grandes en 2 columnas: AgentWallet ("Disponible") y DriveFlow ("Próximamente"), cada una con logo, captura de la app y CTA.

### 4.10 AgentWallet — `/soluciones/agentwallet` · AgentWallet · prerender

Claro, sólido, sin degradados ni vidrio. Roboto. Cards radius 16, controles radius 8.

| Orden | Sección | Diseño |
|---|---|---|
| 1 | Hero | Fondo #023047, texto blanco. Logo, título "Tu salud financiera, clara y bajo control", subtítulo, botón amarillo #ffb703 con texto #023047 "Probar gratis" y captura de la app a la derecha |
| 2 | Qué resuelve | Fondo #f3f9fc. 6 features en 3 columnas: presupuesto vs. real, alertas de obligaciones, agente de IA, metas, reportes, gratis para empezar. Ícono sobre #d9eef7 en #219ebc |
| 3 | Cómo funciona | 3 pasos numerados con captura cada uno, cards blancas con sombra AgentWallet |
| 4 | Cierre | Mascota a la izquierda, texto y botón amarillo a la derecha |

Destino del botón: `https://agentwallet.co/?utm_source=startiot&utm_medium=portal&utm_campaign=soluciones`.

### 4.11 DriveFlow — `/soluciones/driveflow` · DriveFlow · prerender

Siempre oscuro, como la app.

| Orden | Sección | Diseño |
|---|---|---|
| 1 | Hero | Fondo #0f172a con rejilla de líneas 1 px blanco 6 % cada 88 px y una línea diagonal azul #1e4070 con punto de 16 px. Centrado: logo D/F 96 px con brillo azul (`0 0 24px rgb(59 130 246/.45)`), "DRIVEFLOW" Roboto 300 48 px tracking .3em, badge "Próximamente", subtítulo #94a3b8 |
| 2 | En tu celular | 4 features sobre cards #1e293b radius 16: salud del vehículo (verde/ámbar/rojo), alertas inteligentes, rastreo en tiempo real, asistente conversacional. Capturas de la vista Cliente |
| 3 | Para empresas | Captura de la vista Empresa a la izquierda; a la derecha 3 features: flotas, conductores, pagos y planes |
| 4 | Lista de espera | Card #0f172a radius 16, borde blanco 12 %, 2 columnas. Izquierda: título, texto y 3 beneficios. Derecha: nombre, correo, tipo (persona/empresa); campos #1e293b alto 56 px; botón #3b82f6 "Unirme" en mayúsculas tracking .08em. Al enviar, el formulario se reemplaza por la confirmación |

### 4.12 Nosotros — `/nosotros` · Start IoT · prerender

Hero corto. Historia en 2 columnas (texto 6/12, imagen 6/12). Valores en 3 features. Equipo en tarjetas centradas con avatar 72 px (`gradient-brand` e iniciales). Banda final a contacto.

### 4.13 Contacto — `/contacto` · Start IoT · prerender

2 columnas 320 px / resto. Izquierda: cards de canal (WhatsApp, correo, horario) con ícono y acción. Derecha: card con formulario: nombre, empresa, correo, celular, interés en chips (Tienda, Automatización, AgentWallet, DriveFlow) y mensaje. Al enviar, mensaje de éxito en el lugar del formulario.

### 4.14 Cuenta — `/cuenta` · Start IoT · cliente

Ancho máx. 860 px. Pestañas: Mis pedidos · Ingresar · Registro; activa con borde inferior 3 px `brand-fg`. Mis pedidos: filas con código, fecha, estado (badge), total y "Ver". Formularios de 460 px de ancho.

### 4.15 404 — `**` · Start IoT · prerender

Centrado: "404" 96 px `gradient-brand` en el texto, "No encontramos esta página", buscador de la tienda y 3 botones a Tienda, Servicios y Soluciones.

### 4.16 Admin — `/admin` · neutra · cliente con rol

Barra lateral 256 px slate-900; contenido en slate-50. Vistas: pedidos, envíos, pagos, gastos, ganancias. Tablas con encabezado fijo, filas de 56 px, badge por estado y filtros arriba. Sin degradados.

---

## 5. Accesibilidad y calidad visual

- Contraste mínimo 4.5:1 para texto en las 5 marcas y los 2 temas.
- Área táctil mínima de 44×44 px.
- Foco visible: anillo 3 px `brand` 30 %.
- Imágenes con `alt`; piezas del configurador como `<button aria-pressed>`; fichas como diálogo con foco atrapado.
- Movimiento reducido: sin saltos ni pulsos con `prefers-reduced-motion`.
