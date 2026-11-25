# Product

Start: portal paraguas de un grupo colombiano de tecnología con cuatro líneas de negocio. Confirmado por el usuario en la sesión del 24–25 nov 2026; lo inferido se marca *(inferido)*.

## Platform
web

## Stack
Angular 20 (SSR, zoneless, signals), Tailwind v4 con tokens por marca (`data-brand`), GSAP + ScrollTrigger, `@google/model-viewer`. Backend Spring Boot + Postgres (Neon), pagos Wompi, dropshipping Dropi, CRM en Apps Script. Cloud Run en GCP (patrón AgentWallet).

## Users
- Persona natural que quiere proteger su casa, su carro, su moto, su mascota o su finca.
- Instaladores y empresas de seguridad que compran equipos.
- Empresas que quieren automatizar procesos con IA (Start AI).
- Personas que buscan ordenar sus finanzas (Edifica) y motociclistas (DriveFlow, lista de espera).

## Product Purpose
Un solo portal que presenta las cuatro líneas y lleva a cada visitante a su acción: comprar seguridad electrónica (tienda y «Personaliza tu kit»), cotizar automatizaciones, descargar Edifica (redirección a su landing con código de referido) o unirse a la lista de espera de DriveFlow. Todo lead llega al CRM, salvo Edifica.

## Positioning
«Agenda 2030»: una empresa de tecnología que va un paso adelante. Sencillo, seguro y convencido de que vende. Debe sentirse al nivel de Apple, con energía Iron Man / Cyberpunk 2077 (HUD, reactor, luz), no a una tienda genérica de dropshipping.

## Operating Context
Colombia, español, precios en COP. Mucho tráfico móvil. Productos de Dropi con precio sugerido.

## Capabilities and Constraints
- Solo hardware: sin planes de rastreo ni instalación (manuales como fidelización).
- Cada línea conserva su color: Start IoT cian → morado (fuego morado), Start AI oro y morado sobre azul noche, Edifica marino `#023047` + `#219ebc` + amarillo `#ffb703`, DriveFlow azul `#2563eb` → verde `#10b981`.
- Arte gráfico original en SVG (llamas, estrellas, galaxias, reactor, sonda tipo James Webb), animable con GSAP. Fotos y capturas reales donde se muestra un producto o una app; nunca mockups HTML de apps.

## Brand Commitments
Palabras claras y certeras. CTA por línea: «Ver tienda», «Ver componentes y servicios», «Descarga la app», «Únete a la lista de espera».

## Evidence on Hand
Logos y capturas de Edifica (`AgentWallet/landing-web/public`), app DriveFlow (Ionic/Angular), modelos 3D en `frontend/public/3d`, catálogo Dropi (V9).

## Product Principles
1. Cada línea vende en una pantalla: una idea, un CTA.
2. El movimiento cuenta una historia (oscuridad → luz → control), no decora.
3. Todo lo que se muestra funciona: carrito, pago, formularios, CRM.

## Accessibility & Inclusion
AA de contraste, foco visible, `prefers-reduced-motion` muestra el cuadro final de cada animación, sin scroll horizontal en 360 px *(inferido)*.
