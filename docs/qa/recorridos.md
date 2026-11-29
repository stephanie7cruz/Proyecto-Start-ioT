# Recorridos de QA del portal Start (25 nov 2026)

Método: cada recorrido solo **anota hallazgos** en todas las páginas (escritorio 1440 y móvil 390). Después se corrige todo junto y se vuelve a recorrer. Público: ingenieros, empresarios, coordinadores logísticos y personas que protegen su casa.

## Recorrido 1 — hallazgos

### Portada (/)
- H1 Hero con un solo copy. Debe contar dos momentos: inseguro (impacto) y protegido (calma), y el CTA principal decir «Protege tus activos».
- H2 CTA secundario «Conoce las líneas» es débil y habla de nosotros, no del cliente.
- H3 Tarjeta de Edifica con foto genérica de app; Edifica tiene fotos propias (personas reales).
- H4 Seguridad: «Configura la seguridad de cada activo.» es descriptivo, no vende.
- H5 Start AI: fotos de máquinas no conectan con el dolor real del cliente (papeleo, gestión documental manual). Debe ser fondo completo con el estrés documental y un diseño más trabajado.
- H6 Start AI usa amarillo, que no es su paleta. El legacy usa azul cobalto `#2563eb` y cian `#06b6d4` sobre azul noche.
- H7 Edifica: una sola captura; faltan imágenes (dolor → alivio) y relato.
- H8 Logos de Start IoT y Start AI: son la misma estrella en degradado. Deben ser SVG de color sólido y distintos entre sí.

### Navbar
- N1 Logo en PNG con letras finas: se pierde a 28 px. Usar el SVG sólido.
- N2 Panel: el bloque de marca usa el logo en degradado; pasar al SVG sólido de cada marca.

### Tienda (/tienda, /producto)
- T1 Productos sin foto muestran una ficha de neón infantil. Reemplazar por ilustración sobria (fondo claro, ícono de línea sólido).
- T2 Encabezado plano «Tienda de seguridad electrónica». Falta el formato de tienda tipo Apple: título con promesa y tira de categorías.

### Start AI (/servicios, /products, /billing)
- A1 Todo en amarillo (botones, insignias, precios). Pasar a la paleta legacy cobalto/cian.
- A2 /servicios: el titular depende de la animación por palabras; si el JS tarda, queda invisible.

### Edifica (/soluciones/edifica) y DriveFlow (/soluciones/driveflow)
- L1 Titulares que dependen de la animación por palabras (mismo riesgo que A2).

### Footer
- F1 Usa el logo PNG viejo, fondo claro que no continúa el navbar oscuro, «Modo oscuro» suelto. Falta presentar las 4 marcas y un cierre comercial.

### Flujo de compra
- Pendiente E2E: agregar al carrito → checkout → pedido creado → URL de Wompi; lista de espera → CRM; cotización → CRM.

## Correcciones del recorrido 1
- H1/H2 Hero con dos momentos que cambian con la escena: «Basta un descuido para perder lo que te costó años.» → «Protege lo que más quieres. Y vuelve a dormir tranquilo.»; CTA «Protege tus activos» y «Mira las 4 soluciones».
- H3/H7 Edifica con sus fotos reales (landing-web/public/fotos): relato Antes → Con Edifica → Después, beneficios y foto propia en la tarjeta.
- H4 Seguridad: «Mira en 3D dónde va cada equipo, antes de comprar.»
- H5/H6 Start AI: fondo completo de expedientes en papel, «Tu equipo no se contrató para pasar papeles.», tabla hoy → automatizado, paleta legacy cobalto/cian.
- H8/N1/N2 Logos SVG sólidos redibujados del original: Start (tinta), Start IoT (violeta), Start AI (cobalto); versión compacta para navbar, panel y footer.
- T1 Fichas de categoría sobrias (fondo claro, trazo grafito, acento violeta). T2 Encabezado tipo Apple Store con tira de categorías; primero productos con foto; nombres sin mayúsculas sostenidas; botones de acción en color sólido.
- A1 Tokens de Start AI a cobalto/cian en todo el sitio. A2/L1 Verificado: `porPalabras` usa `gsap.from`, el titular es visible sin JS.
- F1 Footer oscuro con cierre comercial, las 4 marcas y garantías; sin «Modo oscuro».
- Extra: /api/catalogo/servicios tardaba 4,4 s por llamada al CRM; caché de 10 min en el backend.

## Recorrido 2 — hallazgos (escritorio 1440 y móvil 375)
- Sin scroll horizontal en 19 rutas a 375 px. Sin errores de compilación.
- E2E API: lead `LEAD-…` OK; lista de espera DriveFlow `REG-…` OK (exige `aceptaDatos`); pedido `SIO-…` OK y exige el complemento requerido; `checkoutUrl` vacío en local por falta de llaves Wompi (esperado; staging usa sandbox).
- R2-1 /soluciones: «Una sola casa, cinco soluciones» con tarjetas genéricas; la portada dice 4. Debe mostrar las 4 marcas con logo.
- R2-2 /nosotros: promete «Instalación profesional, red de instaladores», contradice «solo hardware, sin técnicos». Titular inflado («la revolución del IoT»). CTA invita a «instalar con nosotros».
- R2-3 /soluciones/driveflow: ilustración de moto con calcomanías en vez de foto real y capturas reales de la app; promesas sin respaldo (RTOS, 4G, «primeros 200»); tarjetas genéricas.
- R2-4 /soluciones/edifica: solo el teléfono simulado; faltan la captura real y las fotos de personas.
- R2-5 Portada DriveFlow: copy corto y 10 chips sueltos; agrupar en beneficios.
- R2-6 Portada: «Rastreador GPS desde $14.000» es real (Mini GPS EH de Dropi). Sin cambio.

## Correcciones del recorrido 2
- R2-1 /soluciones: «4 soluciones. Un solo aliado.» con las 4 marcas, su logo, frase, texto y CTA.
- R2-2 /nosotros: sin instalaciones; equipos listos para conectar con manual, soporte y un solo aliado; CTA para distribuidores.
- R2-3 /soluciones/driveflow: foto real a pantalla completa, capturas reales de la app que rotan, 3 beneficios, lista de espera sin promesas sin respaldo.
- R2-4 /soluciones/edifica: captura real y relato con fotos (antes, con Edifica, después).
- R2-5 Portada DriveFlow: 3 beneficios agrupados en vez de 10 chips.

## Recorrido 3 — navbar elemento por elemento
- N3 El buscador lleva a /tienda?q=… pero la tienda ignora `q` (muestra los 177). Además se ven dos «x» (la nativa del input search y la de cerrar).
- N4 Edifica y DriveFlow apuntan a /#edifica y /#driveflow en lugar de sus páginas; paneles con 2 enlaces, pobres.
- N5 «Agenda un diagnóstico» va a /contacto; el formulario de diagnóstico de Start AI está en /servicios#diagnostico.
- N6 «Personaliza tu kit» en el navbar, «Arma tu kit» en el resto. «Instaladores» contradice solo hardware.
- N7 Bloque de marca del panel solo con texto: falta la foto de la línea (como las tarjetas de la portada).
- N8 Punto de DriveFlow en el mismo azul de Start AI; DriveFlow usa su verde.
- N9 Lema de Start AI en el panel desactualizado.
- B1 (usuario) Módulos de Start AI tardan ~4 s: vienen del CRM en cada visita y el front trae catálogo y precios escritos a mano. Deben vivir en la base de datos y servirse desde el backend.

## Corrección B1 — catálogo de Start AI en la base de datos
- V10 `catalogo_ai` con los 11 módulos publicados; GET /api/catalogo/servicios lee de la base de datos (4,4 s → 0,014 s). El tick horario lo refresca desde el CRM, donde se sigue editando.
- POST /api/catalogo/cotizar calcula implementación, IVA, total y mensualidad con precios de la base de datos; /api/leads recalcula la cotización en el servidor e ignora montos del navegador.
- Front sin catálogo ni precios escritos a mano: se quitó FALLBACK_PRODUCTS, la tarjeta NEXUS de la portada lee el catálogo, la propuesta pide la cotización al backend. Corrige un cobro doble de NEXUS (antes $3.570.000, ahora $1.785.000 con IVA).
- Pruebas: backend 6/6 (nuevas: catálogo y cotización), front 27/27.

## Correcciones del recorrido 3 (navbar)
- N3 La tienda lee `?q=` (camara → 38 productos); sin la «x» nativa duplicada; el buscador sugiere «Lo más buscado».
- N4 Edifica y DriveFlow enlazan a sus páginas (/soluciones/edifica, #descuento; /soluciones/driveflow, #lista) con 4 enlaces cada uno.
- N5 «Pide tu diagnóstico» → /servicios#diagnostico. N6 «Arma tu kit en 3D»; «Distribuidores» en vez de instaladores.
- N7 Bloque de marca con la foto de la línea, velo sólido de su color, logo, frase y CTA.
- N8 Punto de DriveFlow en su verde. N9 Lemas alineados con la portada.
- Tienda: el catálogo local con precios ya no se muestra como valor inicial ni como respaldo; todo sale de la API. Queda en el front solo como dato de pruebas.
- Pendiente para staging: mover al backend las reglas de compatibilidad y datos técnicos del configurador (configurador.data: CATALOGO, voltaje, instalación); hoy el backend ya guarda `requiere` y `compatibles` y valida el pedido.

## Recorrido 4 — como cliente real (escritorio 1024)
Persona asustada que protege su carro y empresaria que quiere automatizar.
- Seguridad: portada → «Protege tus activos» → Personaliza (carro) → rastreador + cámara → «Guardar escudo» → «Revisar y pagar» → carrito → «Ingresa y paga» → crea cuenta → regresa a /checkout con nombre y correo → pedido `SIO-…` $140.000 → seguimiento → aparece en «Mi cuenta». OK.
- Automatización: /products → NEXUS + Prism → /billing: implementación $2.000.000, IVA $380.000, total $2.380.000, mensualidad $300.000 (servidor) → solicitud enviada. OK.
- C1 La referencia de la cotización (`SAI-…`) la inventa el front con la hora; debe ser el código que devuelve el backend (`LEAD-…`).
- C2 /cuenta dice «¿Compraste sin cuenta? Sigue tu pedido con el código»: ya no se compra sin cuenta.
- C3 /cuenta no explica que se llega ahí para pagar (cuando viene con ?volver=/checkout).
- C4 El celular dado al crear la cuenta no se prellena en el checkout.
- C5 /billing no prellena nombre, correo y celular con la sesión.
- C6 /servicios devolvió 500 en SSR mientras el backend reiniciaba (verificar que sin API la página igual responde).

## Correcciones del recorrido 4 y pedidos del usuario
- Login para pagar y seguir pedidos: POST /api/pedidos, /pago y GET /api/pedidos/{codigo} exigen sesión; cada cuenta solo ve y paga sus pedidos (otra cuenta recibe 404). /checkout y /pedido redirigen a /cuenta y vuelven solos.
- C1 La referencia de la cotización es el código del backend. C2/C3 /cuenta explica «Un paso antes de pagar». C4/C5 Checkout y /billing se prellenan con nombre, correo y celular de la sesión (el login devuelve el celular). C6 Verificado: sin backend las páginas responden 200.
- Sin datos mock en el front: el catálogo legacy y los productos de espacios quedaron solo en src/testing (pruebas). La ficha de producto toma compatibles, requisitos, instalación y voltaje de la API. /servicios muestra los módulos de la base de datos. Prueba: cambiar nombre y precio en la base de datos cambia el portal y la cotización.
- CRM (Apps Script): al guardar o publicar módulos de Start AI el portal se actualiza al instante; pestaña ProductosTienda para editar la tienda y publicarla (POST /internal/productos con token).
- /servicios: hero a pantalla completa con la foto del papeleo, sin el diagrama de nodos.

## Recorrido 5 — celular (375): moto, lista de espera, carrito
- Menú móvil → Seguridad → Moto → rastreador + candado → carrito → pago con sesión → pedido `SIO-…` $90.000. Lista de espera de DriveFlow enviada. Sin scroll horizontal.
- D1 Página DriveFlow: tarjeta clara con campos negros y etiquetas ilegibles (tema oscuro forzado) → tarjeta oscura.
- D2 Texto «cuéntanoslo en el mensaje» sin campo de mensaje → quitado; botón unificado «Unirme a la lista de espera».
- A11Y-1 La casilla de autorización se anunciaba «on» → aria-label.
- M1 Nombres cortados en el carrito móvil → la cantidad baja a su propia fila.
- M3 Bogotá D.C. llena sola la ciudad.
- C7 El carrito y la propuesta mostraban nombre y precio copiados al agregar → se refrescan con la API; lo retirado sale del carrito.
- Pendiente M2: ofrecer la dirección del pedido anterior en el checkout.

## Recorrido 6 — barrido automático (22 rutas, 1280)
- Sin imágenes rotas, sin «undefined/NaN/null», un H1 por página, sin enlaces internos a rutas inexistentes, sin botones ni enlaces sin nombre accesible.
- Ficha de producto: «Funciona con» sale de compatibles y requisitos de la base de datos.
- M2 resuelto: GET /api/cuenta/direccion; el checkout ofrece la dirección y el documento del último pedido (solo llena lo vacío).

## Recorrido 7 — copys
- K1 Título de la portada: «Start | Protege lo tuyo y automatiza tu empresa» (era «Rastreo GPS…»).
- K2 Tarjeta Start AI alineada con el mensaje del papeleo: «Menos papeleo, más ventas: la IA hace el trabajo manual.»
- K3 «Arma tu kit en 3D» en todo el sitio. K8 «Ver dónde va cada equipo» (no instalamos).
- K6 Edifica: «Por venir de Start usas el código STARTIOT al crear tu plan» (era «y su beneficio»).
- K11 /products: el filtro de categorías sale del catálogo (una categoría nueva del CRM aparece sola); se quitaron los rangos de precio escritos a mano.
- K13 Nombres en MAYÚSCULAS legibles en /manuales; nombreVisible conserva códigos y unidades (A050, GF07, 12 V 2 A).
- Por confirmar con el negocio: correo de soporte «soporte@startiot.co» en /contacto.

## Recorrido 8 — teclado y accesibilidad
- Hay «Saltar al contenido» y foco visible (contorno cian) en el navbar.
- A11Y-3 Con teclado el panel no se podía usar: el foco lo abría y Enter lo cerraba, y Tab saltaba a la siguiente entrada sin entrar al panel. Ahora Enter o Espacio abren el panel y llevan el foco al primer enlace; Tab lo recorre; Esc lo cierra y devuelve el foco al botón. El clic del mouse solo abre (el paso del cursor ya lo abre).
- Nota de desarrollo: el HMR de Angular a veces sirve plantillas viejas; reiniciar `ng serve` y borrar `.angular/cache` antes de validar cambios de plantilla.

## Recorrido 9 — revisión visual con servidor limpio (1280)
- Hero, tarjetas de las 4 soluciones, vitrina 3D (carga y gira), Start AI, Edifica y DriveFlow revisados sin plantillas en caché.
- La tarjeta de Start AI usaba una foto vieja de tecnología; ahora la misma foto del papeleo de su sección.

## Recorrido 10 — listo para staging
- `ng build` de producción fallaba: `manuales/:slug` estaba en prerender sin parámetros. Además el prerender congelaba catálogo y precios al compilar. Ahora todo se renderiza en el servidor en cada visita (RenderMode.Server); solo los legales se prerenderizan; sesión, carrito, pago y cotización van en el cliente.
- SSR de producción probado: 9 rutas en 200 aun sin acceso a la API, y la ruta inexistente responde 404 (RESPONSE_INIT).
- Pruebas: front 27/27, backend 8/8, check:tokens OK.

### Para salir a staging (falta del lado del negocio)
1. Aprobar la creación del proyecto `startiot-staging` en GCP y `terraform apply` (tiene costo).
2. Cargar secretos: llaves sandbox de Wompi, `APP_INTERNAL_TOKEN`, URL del CRM y `DROPI_TOKEN`.
3. En el CRM (Apps Script): propiedades `PORTAL_API_URL` y `PORTAL_INTERNAL_TOKEN`, y desplegar el repo `crm` (rama fix/ux).
4. Confirmar el correo de soporte que se muestra en /contacto.

## Feedback de staging (28–29 nov 2026) — resuelto
Plan: `docs/2026-11-28-feedback-staging.md`.
- **API arriba:** los 4 secretos que faltaban quedaron cargados; Terraform completó API, acceso público y Scheduler (0 destrucciones); API revisión 00003 con `api:8e2032d`. `health` UP, 177 productos, 11 módulos (migraciones en Neon OK).
- **CORS:** el backend solo aceptaba la URL `…-mftyetukeq-uc.a.run.app` del web; ahora acepta las dos URL de Cloud Run.
- **Errores visibles:** tienda y configurador muestran «No pudimos cargar» con Reintentar y WhatsApp en vez de «0 productos» o «$0»; el configurador sin equipos dice «Elige tus equipos».
- **Confianza:** START IOT SYSTEM SAS, NIT 901.876.210-8, Calle 72 # 8-13 Bogotá, WhatsApp 319 265 0209 y startiotpro@gmail.com en términos, privacidad, footer, contacto, checkout y portada (fuente: `core/brand/empresa.ts`).
- **Portada:** accesos directos bajo el hero; tarjetas a la página de cada línea; `/driveflow` y `/edifica`.
- **Celular:** texto 16 px, toques de 44 px (íconos, footer, casillas, puntos del carrusel), progreso del visor 3D.
- Verificado en staging a 390 px: 177 productos con precio, configurador con equipos reales, sin «$0», sin scroll horizontal, legales sin marcadores.
- Pendiente: recorrido de compra y cotización completos en staging (crea cuenta, pedido y lead de prueba en el CRM real).
