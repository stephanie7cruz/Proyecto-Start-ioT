# Identidad de cada línea comercial

21 nov 2026. Fuente de verdad visual: `frontend/src/styles/tokens/brands.css` (un bloque por `data-brand`).

**Regla:** el portal es uno solo. El header y el footer son los mismos en todas las páginas, porque son la casa Start IoT. **Todo lo que hay entre el header y el footer es de la línea:**
- sus colores, su tipografía, su forma;
- su voz;
- su momento de movimiento con GSAP.

Nunca se mezclan. Una página de software no usa el degradado del logo Start IoT. La tienda no usa el dorado de la agencia.

## Las cuatro líneas

| | **Start IoT · e-commerce** | **Start AI · agencia** | **Edifica · finanzas** | **DriveFlow · movilidad** |
|---|---|---|---|---|
| Qué vende | Kits de rastreo GPS y seguridad electrónica (Dropi) | Consultoría y software a la medida | App de finanzas personales (proyecto aparte) | Dispositivo y app para motos (en desarrollo) |
| A quién | Familias, dueños de carro o moto, pequeños negocios | Gerentes y dueños de empresa | Personas que quieren ordenar su plata | Domiciliarios, mensajeros y flotas |
| Rutas | `/`, `/personaliza`, `/tienda`, `/producto`, `/carrito`, `/checkout`, `/pedido` | `/servicios`, `/products`, `/billing` | `/soluciones/edifica` → landing de Edifica | `/soluciones/driveflow` |
| Logo | Estrella cian → azul → violeta | Estrella dorada | La E de tres pisos con la flecha amarilla | Monograma DF |
| Tema | Claro | **Oscuro** azul marino | Claro azul hielo | **Siempre oscuro** |
| Color de acción | Degradado del logo profundo `#0a7a86 → #2a6a9c → #5b3592` | Dorado `#D5B317` con texto azul marino | Azul petróleo `#219ebc` → marino `#023047` | Azul `#1d4ed8` → verde `#047857` |
| Texto y estructura | Navy `#1d2b5c` | Blanco hielo `#e8eefb` sobre `#0a1628` | Marino `#023047` | Blanco sobre `#020617` |
| Acento | Violeta `#6b3fa0`, cian `#1fc4cf` | Violeta `#8760BE`, cian `#4FE8FF` | Amarillo `#ffb703`, naranja `#fb8500` | Verde `#10b981` |
| Tipografía | Segoe UI / sistema, 700 en títulos | **Plus Jakarta Sans** 800, apretada | **Roboto**, 700 en títulos | **Roboto 300**, liviana |
| Forma | Radio 8–12, tarjetas blancas sobre gris claro | Radio 20, líneas finas doradas, nada de sombra gris | Radio 16, sólido, sin vidrio ni degradados de decoración | Radio 16, rejilla técnica |
| Voz | Cercana y práctica: «Arma tu kit», «Te lo instalamos», «Sabes dónde está». | Directa, de gerente a gerente: «Ordenamos tu operación», «Diagnóstico», «Sin hojas de cálculo sueltas». | Cálida y honesta: «Cada cuenta en su fecha», «Pregúntale a Max», nunca promete lo que la app no hace. | Corta y de calle: «Tu moto, conectada», «Rutas», «Antirrobo». |
| No usa | Dorado, letra de máquina, tono corporativo | Degradado del logo, fotos de vehículos, «kit» | Rojo, vidrio, jerga financiera | Tema claro |

## Movimiento: un momento propio por línea (GSAP)

Cada línea tiene **un solo** momento de movimiento que la identifica. No se usan animaciones genéricas de «aparecer al hacer scroll» en todas las secciones.

| Línea | Momento | Qué pasa |
|---|---|---|
| Start IoT | **El kit se arma solo** | Al cargar el inicio, cada pieza (GPS, botón SOS, micrófono…) llega desde fuera de la foto y encaja sobre el carro, una por una. El titular entra por palabras. |
| Start AI | **La operación se conecta** | En /servicios, las áreas sueltas de la operación (WhatsApp, ventas, cotizaciones, facturación, inventario, reportes) llegan dispersas, se acomodan y se unen al sistema con hilos dorados que se trazan uno a uno; luego laten como información que fluye. |
| Edifica | **Cada cuenta en su fecha** | El mismo momento de su landing: las cuentas del mes llegan regadas; al bajar se ordenan y el titular cambia de «Facturas regadas. Plata que no alcanza.» a «Cada cuenta en su fecha.». Los pasos con Max suben como pisos. |
| DriveFlow | **La ruta se dibuja** | Una ruta se traza sobre el hero mientras bajas, y el LED del dispositivo late. |

Las tres reglas:
1. Con `prefers-reduced-motion` no hay desplazamientos: el contenido está visible desde el inicio.
2. Si GSAP no carga, la página está completa y legible. La animación siempre parte de un estado visible.
3. GSAP se carga solo en el navegador y solo en la página que lo usa (import dinámico).

## Edifica en el portal

- **Identidad:** Edifica es AgentWallet con su marca nueva (19 nov 2026). Sus colores y su logo salen de la landing (`AgentWallet/landing-web`, `marcaEdifica.ts`).
- **Página:** `/soluciones/edifica` (la ruta vieja `/soluciones/agentwallet` redirige ahí).
- **Flujo:** registro → código de referido `STARTIOT` → botón «Ir a Edifica» que lleva a su landing con UTM. El portal no repite la landing de Edifica: la presenta y la envía.
