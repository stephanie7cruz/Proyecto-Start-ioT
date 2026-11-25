import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CATALOGO_LOCAL, TiendaService } from '../../core/services/tienda.service';
import { ProposalService } from '../../core/services/proposal.service';
import { CopPipe, LogoMarca, UiIcon } from '../../shared/ui';
import { ESCRITORIO, momento } from '../../core/motion/gsap';
import { RegistroForm } from '../ecosistema/ecosistema';
import { environment } from '../../../environments/environment';
import { Plataforma } from './arte';

/** Código de referido de Start IoT en AgentWallet (backend: agentwallet.codigo-referido). */
const REFERIDO = 'STARTIOT';
const u = (id: string, w = 1800) => `https://images.unsplash.com/photo-${id}?w=${w}&q=72&auto=format&fit=crop`;

/** Banner de marcas: cuatro columnas sólidas, el logo es lo que se ve. */
const MARCAS = [
  { id: 'seguridad', logo: 'startiot', linea: 'Seguridad electrónica', frase: 'Ve, controla y protege lo tuyo desde el celular.', dato: 'Tienda y configurador 3D', clase: 'l-iot', foto: u('1558002038-1055907df827', 1200) },
  { id: 'automatizacion', logo: 'startai', linea: 'Automatización con IA', frase: 'Tu negocio vende y atiende 24/7, sin sumar nómina.', dato: 'Software para empresas', clase: 'l-ai', foto: u('1686223678656-6e7e9ae98416', 1200) },
  { id: 'edifica', logo: 'edifica', linea: 'Finanzas personales con IA', frase: 'Tu dinero con un plan y una IA que te rinde cuentas.', dato: 'App móvil', clase: 'l-ed', foto: u('1551650975-87deedd944c3', 1200) },
  { id: 'driveflow', logo: 'driveflow', linea: 'Movilidad conectada', frase: 'Tu moto ubicada, al día y protegida en una app.', dato: 'Lista de espera abierta', clase: 'l-df', foto: u('1774177897765-2f209360a38d', 1200) },
] as const;

const PUNTOS_KIT = [
  { t: 'Rastreador GPS', d: 'Ubicación en tiempo real', x: 52, y: 40 },
  { t: 'Botón de pánico', d: 'Alerta al celular', x: 33, y: 30 },
  { t: 'Corte de motor', d: 'Apagado remoto', x: 68, y: 56 },
  { t: 'Cámara', d: 'Grabación en ruta', x: 60, y: 22 },
];

const ACTIVOS_KIT = [
  { id: 'carro', nombre: 'Carro y camioneta', icono: 'directions_car' },
  { id: 'moto', nombre: 'Moto', icono: 'two_wheeler' },
  { id: 'flotas', nombre: 'Flotas y logística', icono: 'local_shipping' },
  { id: 'casa', nombre: 'Casa y apartamento', icono: 'home' },
  { id: 'negocio', nombre: 'Oficina o local', icono: 'storefront' },
  { id: 'finca', nombre: 'Finca', icono: 'cottage' },
];

/** Start AI: personas y operaciones que ya funcionan solas. */
const FOTOS_AI = [
  { foto: u('1655393001768-d946c97d6fd1', 1400), alt: 'Brazo robótico blanco en una línea automatizada', t: 'Operación automatizada', d: 'Procesos que se ejecutan solos, 24/7.' },
  { foto: u('1668511238530-ab0d1bc3037c', 1400), alt: 'Operaria revisando datos en una tableta', t: 'Decisiones con datos', d: 'Tu equipo ve en tiempo real lo que pasa en la operación.' },
  { foto: u('1716191300006-ea66bf47e2b9', 1400), alt: 'Robot autónomo moviendo carga en una bodega', t: 'Escala sin fricción', d: 'Crece en volumen sin crecer en tareas manuales.' },
];

const TECNICO = [
  { t: 'Agentes de IA', d: 'Atienden, califican y hacen seguimiento por WhatsApp.' },
  { t: 'MCP', d: 'Conectamos tus sistemas para que la IA actúe con tus datos.' },
  { t: 'RAG', d: 'Respuestas con tus documentos y tu catálogo, no inventadas.' },
  { t: 'Flujos n8n', d: 'Procesos que se ejecutan solos y escalan contigo.' },
  { t: 'Harness y evaluación', d: 'Cada agente se mide antes de tocar a un cliente.' },
  { t: 'Analítica', d: 'Tableros con lo que pasa en tu negocio, hoy.' },
];

const DF_DATOS = ['Gasolina', 'Mantenimiento', 'Odómetro', 'Rutas recorridas', 'SOAT', 'Tecnomecánica', 'Multas', 'Impuestos', 'Navegación', 'GPS'];

/**
 * Portada paraguas de Start (25 nov 2026). Público: ingenieros, empresarios y coordinadores logísticos.
 * Tono sobrio: IBM Plex Sans, colores sólidos, fotos reales, logos de marca grandes, GSAP con scroll.
 * 1 · Hero a pantalla completa: la escena insegura y, al bajar, la protegida (GSAP).
 * 2 · Banner de 4 columnas con los logos.  3 · Seguridad (vitrina 3D).  4 · Start AI (fotos con scroll).
 * 5 · Edifica (captura real + gráfica que sube).  6 · DriveFlow (capturas reales rotando + lista de espera).
 */
@Component({
  selector: 'app-inicio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterLink, CopPipe, UiIcon, LogoMarca, RegistroForm, Plataforma],
  template: `
    <!-- 1 · Hero a pantalla completa: de lo inseguro a lo protegido al bajar (GSAP) -->
    <section class="portada relative isolate overflow-hidden" aria-labelledby="titulo-hero">
      <figure class="fondo inseguro"><img [src]="fotoInsegura" alt="Persona encapuchada junto a un carro de noche" fetchpriority="high" /></figure>
      <figure class="fondo seguro"><img [src]="fotoSegura" alt="Familia tranquila en casa" /></figure>
      <div class="velo-hero" aria-hidden="true"></div>
      <div class="contenedor relative flex min-h-[calc(100svh-3.25rem)] items-center py-16">
        <div class="texto-hero">
          <h1 id="titulo-hero" class="display titulo-hero">Protege lo que más quieres. Multiplícalo con la última tecnología.</h1>
          <p class="mt-6 max-w-[50ch] text-[1.0625rem] leading-relaxed text-[var(--x-tinta)] opacity-85 md:text-lg">
            Seguridad electrónica, automatización con IA, finanzas personales y movilidad conectada. Un mismo equipo de ingeniería detrás.
          </p>
          <div class="mt-8 flex flex-wrap items-center gap-4">
            <a routerLink="/personaliza" class="boton-claro">Protege lo tuyo</a>
            <a href="#lineas" class="boton-vidrio">Conoce las líneas</a>
          </div>
        </div>
      </div>
    </section>

    <!-- 2 · Las cuatro marcas: un banner de columnas verticales -->
    <section id="lineas" class="papel scroll-mt-14 pt-20 pb-20 md:pt-28" aria-labelledby="titulo-lineas">
      <div class="contenedor">
        <h2 id="titulo-lineas" class="display text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.1] text-[var(--x-grafito)]">4 soluciones. Un solo aliado.</h2>
        <p class="mt-3 max-w-[60ch] text-[1.0625rem] text-[var(--x-grafito-suave)]">Protegemos lo tuyo, automatizamos tu negocio, ordenamos tus finanzas y conectamos tu moto.</p>
      </div>
      <ul class="franjas contenedor mt-10" aria-label="Soluciones Start">
        @for (m of marcas; track m.id; let i = $index) {
          <li class="franja" [class]="m.clase" [class.activa]="franja() === i" (mouseenter)="franja.set(i)" (focusin)="franja.set(i)">
            <a [href]="'#' + m.id" class="franja-enlace" [attr.aria-label]="m.linea">
              <img [src]="m.foto" alt="" loading="lazy" class="franja-foto" />
              <span class="franja-velo" aria-hidden="true"></span>
              <span class="franja-logo"><sio-logo [marca]="m.logo" class="logo-franja" [class.logo-start]="m.logo === 'startiot' || m.logo === 'startai'" /></span>
              <span class="franja-texto">
                <span class="franja-linea">{{ m.linea }}</span>
                <span class="franja-frase">{{ m.frase }}</span>
                <span class="franja-pie"><span>{{ m.dato }}</span><ui-icon name="arrow_forward" [size]="18" /></span>
              </span>
            </a>
          </li>
        }
      </ul>
      <ul class="confianza contenedor mt-10" aria-label="Por qué comprar en Start">
        @for (c of confianza; track c.t) {
          <li><ui-icon [name]="c.i" [size]="22" class="text-[var(--x-grafito)]" /><span><strong>{{ c.t }}</strong>{{ c.d }}</span></li>
        }
      </ul>
    </section>

    <!-- 3 · Seguridad: la vitrina del kit -->
    <section id="seguridad" class="papel seguridad scroll-mt-14 border-t border-[var(--x-linea)] pt-20 pb-24 md:pt-28" aria-labelledby="titulo-seguridad">
      <div class="contenedor grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
        <div>
          <sio-logo marca="startiot" [claro]="false" class="h-24!" />
          <h2 id="titulo-seguridad" class="display mt-5 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.08] text-[var(--x-grafito)]">Configura la seguridad de cada activo.</h2>
          <p class="mt-4 max-w-[44ch] text-[1.0625rem] leading-relaxed text-[var(--x-grafito-suave)]">
            Eliges el activo, ves en 3D dónde se instala cada equipo y qué necesita para funcionar. Todo llega con su manual.
          </p>
          <ul class="activos mt-7" aria-label="Elige qué proteger">
            @for (c of activosKit; track c.id) {
              <li>
                <a routerLink="/personaliza" [queryParams]="{ activo: c.id }" class="activo">
                  <ui-icon [name]="c.icono" [size]="20" class="text-[var(--x-iot)]" /><span>{{ c.nombre }}</span><ui-icon name="chevron_right" [size]="18" class="ml-auto opacity-40" />
                </a>
              </li>
            }
          </ul>
          <div class="mt-7 flex flex-wrap gap-3">
            <a routerLink="/personaliza" class="boton-oscuro">Personaliza tu kit</a>
            <a routerLink="/tienda" class="boton-borde">Ver tienda</a>
          </div>
        </div>

        <div class="vitrina relative">
          <div class="vitrina-3d relative aspect-[16/11]">
            @if (browser) {
              <model-viewer src="/3d/carro.glb" alt="Camioneta en 3D sobre la plataforma" auto-rotate rotation-per-second="14deg"
                camera-orbit="35deg 78deg 92%" camera-target="auto 0.55m auto" interaction-prompt="none" disable-zoom
                shadow-intensity="1.2" shadow-softness="0.6" exposure="1.05" environment-image="neutral" class="absolute inset-0 size-full"></model-viewer>
            }
            @if (sistema()) {
              @for (p of puntosKit; track p.t; let i = $index) {
                <span class="punto-hud" [style.left.%]="p.x" [style.top.%]="p.y" [style.--i]="i">
                  <span class="anillo-hud"></span><span class="texto-hud"><strong>{{ p.t }}</strong><span>{{ p.d }}</span></span>
                </span>
              }
            }
            <sio-plataforma class="pointer-events-none absolute inset-x-[4%] bottom-[-2%] -z-10 block" />
          </div>
          <div class="barra-vitrina">
            <button type="button" class="boton-sistema" [class.encendido]="sistema()" (click)="sistema.set(!sistema())" [attr.aria-pressed]="sistema()">
              <ui-icon [name]="sistema() ? 'visibility_off' : 'my_location'" [size]="18" />{{ sistema() ? 'Ocultar puntos de instalación' : 'Ver puntos de instalación' }}
            </button>
            <a routerLink="/tienda/gps" class="oferta">
              <span class="text-[var(--x-grafito-suave)]">Rastreador GPS desde</span>
              <strong class="tnum">{{ desde() | cop }}</strong>
              <ui-icon name="arrow_forward" [size]="18" />
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- 4 · Start AI: personas y operaciones automatizadas -->
    <section id="automatizacion" class="espacio relative isolate scroll-mt-14 overflow-hidden py-24 md:py-32" aria-labelledby="titulo-ai">
      <div class="contenedor grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <sio-logo marca="startai" class="h-24!" />
          <h2 id="titulo-ai" class="display mt-5 text-[clamp(1.9rem,3.8vw,3.25rem)] leading-[1.08] text-[var(--x-tinta)]">Automatizamos tu operación con software e IA.</h2>
          <p class="mt-5 max-w-[46ch] text-lg leading-relaxed text-[var(--x-tinta-suave)]">Plataformas, harnesses, MCPs y flujos de n8n. <strong class="font-semibold text-[var(--x-ai)]">Crece 10x en 2027.</strong></p>

          <article class="tarjeta-oscura mt-9">
            <div class="flex items-baseline justify-between gap-4">
              <h3 class="display text-xl text-[var(--x-tinta)]">NEXUS</h3>
              <span class="text-sm text-[var(--x-tinta-suave)]">Producto estrella</span>
            </div>
            <p class="mt-2 text-[var(--x-tinta-suave)]">El núcleo de tu operación: CRM con IA, agentes que atienden por WhatsApp y asignación automática de leads, en una sola plataforma.</p>
            <p class="tnum mt-4 text-[var(--x-tinta)]"><span class="font-semibold">{{ 1500000 | cop }}</span> de implementación · <span class="font-semibold">{{ 300000 | cop }}</span> al mes</p>
            <div class="mt-5 flex flex-wrap items-center gap-4">
              <button type="button" class="boton-oro" (click)="agregarNexus()">
                <ui-icon [name]="enPropuesta() ? 'check' : 'add'" [size]="18" />{{ enPropuesta() ? 'En tu propuesta' : 'Agregar a mi propuesta' }}
              </button>
              <a routerLink="/products" class="enlace-claro oro">Ver componentes y servicios<ui-icon name="chevron_right" [size]="18" /></a>
            </div>
          </article>
        </div>
        <div class="fotos-ai relative aspect-[4/3.4] overflow-hidden rounded-2xl">
          @for (f of fotosAi; track f.t; let i = $index) {
            <figure class="foto-ai" [class.primera]="i === 0">
              <img [src]="f.foto" [alt]="f.alt" decoding="async" class="size-full object-cover" />
              <figcaption><strong>{{ f.t }}</strong><span>{{ f.d }}</span></figcaption>
            </figure>
          }
        </div>
      </div>
      <div class="contenedor mt-20">
        <h3 class="text-sm font-semibold text-[var(--x-tinta-suave)]">Lo que construimos para tu negocio</h3>
        <dl class="tecnico mt-5 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          @for (t of tecnico; track t.t) {
            <div class="item-tecnico">
              <dt class="display text-lg text-[var(--x-tinta)]">{{ t.t }}</dt>
              <dd class="mt-1 text-[var(--x-tinta-suave)]">{{ t.d }}</dd>
            </div>
          }
        </dl>
      </div>
    </section>

    <!-- 5 · Edifica -->
    <section id="edifica" class="edifica relative scroll-mt-14 overflow-hidden" aria-labelledby="titulo-edifica">
      <div class="contenedor grid items-center gap-12 py-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:py-32">
        <div>
          <sio-logo marca="edifica" [claro]="false" class="h-12!" />
          <h2 id="titulo-edifica" class="display mt-6 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.1] text-[var(--x-ed)]">Tu libertad financiera, con una IA que rinde cuentas.</h2>
          <p class="mt-5 max-w-[46ch] text-lg leading-relaxed text-[var(--x-grafito-suave)]">
            App con inteligencia artificial y gobernanza sobre la IA: sigue tus finanzas personales, cumple tus metas y aprende a manejar tu dinero. Te aconseja y te guía; tú decides.
          </p>
          <div class="mt-8 flex flex-wrap items-center gap-4">
            <a [href]="urlEdifica" class="boton-edifica">Descarga la app<ui-icon name="download" [size]="18" /></a>
            <span class="text-sm text-[var(--x-grafito-suave)]">Llegas con el código <strong class="text-[var(--x-ed)]">{{ referido }}</strong></span>
          </div>
        </div>
        <div class="relative mx-auto">
          <!-- Patrimonio que sube detrás del teléfono -->
          <svg class="grafica-ed" viewBox="0 0 400 260" aria-hidden="true">
            @for (y of [40, 100, 160, 220]; track y) { <line x1="0" [attr.y1]="y" x2="400" [attr.y2]="y" class="rejilla-ed" /> }
            <path class="area-ed" d="M0 230 L50 222 L100 214 L150 196 L200 188 L250 150 L300 128 L350 84 L400 40 L400 260 L0 260Z" />
            <path class="linea-ed" d="M0 230 L50 222 L100 214 L150 196 L200 188 L250 150 L300 128 L350 84 L400 40" />
          </svg>
          <figure class="telefono-solo"><img src="/marcas/edifica/inicio.webp" alt="Edifica: tu patrimonio y tu balance en la pantalla de inicio" loading="lazy" class="size-full object-cover object-top" /></figure>
        </div>
      </div>
    </section>

    <!-- 6 · DriveFlow: campaña de expectativa -->
    <section id="driveflow" class="driveflow relative isolate scroll-mt-14 overflow-hidden py-24 md:py-32" aria-labelledby="titulo-df">
      <div class="contenedor grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <sio-logo marca="driveflow" class="h-14!" />
          <h2 id="titulo-df" class="display mt-6 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.1] text-[var(--x-tinta)]">Tu moto, conectada y protegida.</h2>
          <p class="mt-5 max-w-[46ch] text-lg leading-relaxed text-[var(--x-tinta-suave)]">Seguridad personalizada para tu moto y todo lo que la rodea, en una sola app.</p>
          <ul class="mt-6 flex flex-wrap gap-2" aria-label="Lo que ves en DriveFlow">
            @for (d of dfDatos; track d) { <li class="chip-df">{{ d }}</li> }
          </ul>
          <div class="formulario-df mt-8">
            <h3 class="text-lg font-semibold">Únete a la lista de espera</h3>
            <p class="mt-1 text-sm">Te avisamos primero cuando abramos.</p>
            <div class="mt-4" data-brand="driveflow"><app-registro-form linea="driveflow" /></div>
          </div>
        </div>
        <div class="telefono-escena rotativo relative mx-auto">
          @for (c of capturasDf; track c.src; let i = $index) {
            <figure class="telefono t-df" [class.visible]="captura() === i"><img [src]="c.src" [alt]="c.alt" loading="lazy" class="size-full object-cover object-top" /></figure>
          }
          <div class="puntos-df" role="tablist" aria-label="Pantallas de DriveFlow">
            @for (c of capturasDf; track c.src; let i = $index) {
              <button type="button" role="tab" [attr.aria-selected]="captura() === i" [attr.aria-label]="c.alt" [class.activo]="captura() === i" (click)="captura.set(i)"></button>
            }
          </div>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; background: var(--x-noche); --x-linea: color-mix(in srgb, var(--x-grafito) 10%, transparent); }
    .display { font-family: 'IBM Plex Sans', var(--font-sans); font-weight: 600; letter-spacing: -0.02em; text-wrap: balance; }
    .contenedor { width: min(100% - 2rem, 1240px); margin-inline: auto; }
    .papel { background: var(--x-papel); }

    .portada { background: var(--x-noche); color: var(--x-tinta); }
    .fondo { position: absolute; inset: 0; margin: 0; z-index: -2; }
    .fondo img { width: 100%; height: 100%; object-fit: cover; }
    .seguro { clip-path: inset(0 0 0 var(--corte, 100%)); }
    .velo-hero { position: absolute; inset: 0; z-index: -1; background: var(--x-noche); opacity: .5; }
    .titulo-hero { font-size: clamp(2.3rem, 5vw, 4.5rem); line-height: 1.04; max-width: 16ch; }
    .boton-claro { display: inline-flex; align-items: center; height: 2.875rem; padding: 0 1.3rem; border-radius: .625rem; background: var(--x-tinta); color: var(--x-noche); font-weight: 600; box-shadow: var(--x-sombra-2); transition: transform .2s; }
    .boton-claro:hover { transform: translateY(-1px); }
    .boton-vidrio { display: inline-flex; align-items: center; height: 2.875rem; padding: 0 1.2rem; border-radius: .625rem; background: var(--x-noche); color: var(--x-tinta); font-weight: 600; box-shadow: 0 0 0 1px var(--x-vidrio-borde); }
    .enlace-claro { display: inline-flex; align-items: center; gap: .15rem; color: var(--x-reactor); font-weight: 500; }
    .enlace-claro.oro { color: var(--x-ai); }
    .enlace-claro:hover { text-decoration: underline; text-underline-offset: 4px; }

    /* Banner de marcas */
    .franjas { display: flex; gap: 6px; height: min(70vh, 560px); padding: 0; }
    .franja { flex: 1; min-width: 0; overflow: hidden; border-radius: .875rem; background: var(--fondo); box-shadow: var(--x-sombra-2); transition: flex .7s cubic-bezier(.2,.8,.2,1); }
    .franja.activa { flex: 1.7; }
    .l-iot { --fondo: var(--x-iot-fondo); --c: var(--x-iot-2); } .l-ai { --fondo: var(--x-ai-fondo); --c: var(--x-ai); }
    .l-ed { --fondo: var(--x-ed); --c: var(--x-ed-sol); } .l-df { --fondo: var(--x-df-fondo); --c: var(--x-df); }
    .franja-enlace { position: relative; display: flex; flex-direction: column; height: 100%; color: var(--x-tinta); }
    .franja-foto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transform: scale(1.04); transition: transform 1.2s cubic-bezier(.2,.8,.2,1); }
    .franja.activa .franja-foto { transform: scale(1); }
    .franja-velo { position: absolute; inset: 0; background: var(--fondo); opacity: .74; transition: opacity .7s; }
    .franja.activa .franja-velo { opacity: .6; }
    .franja-logo { position: relative; flex: 1; display: grid; place-items: center; padding: 1rem 1.5rem; }
    .logo-franja { height: clamp(2.5rem, 3.4vw, 3.5rem); max-width: 100%;
    }
    .logo-franja.logo-start { height: clamp(5rem, 7vw, 7.5rem); }
    .logo-franja { transition: transform .6s cubic-bezier(.2,.8,.2,1); }
    .franja.activa .logo-franja { transform: scale(1.15); }
    .franja-texto { position: relative; display: flex; flex-direction: column; gap: .4rem; padding: 1.25rem 1.5rem 1.5rem; }
    .franja-linea { font-size: .8125rem; font-weight: 600; color: var(--c); }
    .franja-frase { font-size: 1.125rem; font-weight: 600; line-height: 1.3; color: var(--x-tinta); max-width: 28ch; }
    .franja-pie { display: flex; align-items: center; justify-content: space-between; gap: .5rem; padding-top: .75rem; border-top: 1px solid var(--x-vidrio-borde); font-size: .8125rem; color: var(--x-tinta-suave); }
    .l-ed .franja-pie { color: var(--x-ed-3); }
    .franja-pie ui-icon { color: var(--c); }
    @media (max-width: 767px) {
      .franjas { flex-direction: column; height: auto; }
      .franja, .franja.activa { flex: none; }
      .franja-logo { min-height: 11rem; }
      }
    .confianza { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.5rem; padding: 1.5rem 0 0; border-top: 1px solid var(--x-linea); }
    .confianza li { display: flex; gap: .75rem; align-items: flex-start; font-size: .875rem; color: var(--x-grafito-suave); line-height: 1.45; }
    .confianza strong { display: block; color: var(--x-grafito); font-weight: 600; }
    @media (max-width: 767px) { .confianza { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

    /* Seguridad */
    .activos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-top: 1px solid var(--x-linea); }
    .activos li { border-bottom: 1px solid var(--x-linea); }
    .activos li:nth-child(odd) { border-right: 1px solid var(--x-linea); }
    .activo { display: flex; align-items: center; gap: .65rem; min-height: 3.25rem; padding: 0 .85rem; color: var(--x-grafito); font-size: .9375rem; font-weight: 500; transition: background .2s; }
    .activo:hover { background: var(--x-tinta); }
    .boton-oscuro { display: inline-flex; align-items: center; height: 2.875rem; padding: 0 1.25rem; border-radius: .625rem; background: var(--x-grafito); color: var(--x-tinta); font-weight: 600; box-shadow: var(--x-sombra-2); transition: transform .2s, background .2s; }
    .boton-oscuro:hover { background: var(--x-iot-fondo); transform: translateY(-1px); }
    .boton-borde { display: inline-flex; align-items: center; height: 2.875rem; padding: 0 1.2rem; border-radius: .625rem; background: var(--x-tinta); color: var(--x-grafito); font-weight: 600; box-shadow: 0 0 0 1px var(--x-linea), var(--x-sombra-1); }
    .boton-borde:hover { box-shadow: 0 0 0 1px var(--x-iot), var(--x-sombra-1); }
    .vitrina { border-radius: 1rem; background: var(--x-tinta); box-shadow: 0 0 0 1px var(--x-linea), var(--x-sombra-2); overflow: hidden; }
    .vitrina-3d { isolation: isolate; }
    .vitrina-3d model-viewer { --poster-color: transparent; background: transparent; }
    model-viewer::part(default-progress-bar) { display: none; }
    .barra-vitrina { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; padding: .9rem 1.1rem; border-top: 1px solid var(--x-linea); }
    .boton-sistema { display: inline-flex; align-items: center; gap: .45rem; height: 2.5rem; padding: 0 .9rem; border-radius: .5rem; color: var(--x-grafito); font-size: .875rem; font-weight: 600; cursor: pointer; box-shadow: 0 0 0 1px var(--x-linea); }
    .boton-sistema.encendido { background: var(--x-iot); color: var(--x-tinta); box-shadow: var(--x-sombra-1); }
    .oferta { display: inline-flex; align-items: center; gap: .5rem; font-size: .9375rem; color: var(--x-grafito); }
    .oferta strong { font-size: 1.125rem; }
    .oferta:hover strong { color: var(--x-iot); }
    .punto-hud { position: absolute; transform: translate(-50%, -50%); display: flex; align-items: center; gap: .5rem; animation: aparece .5s calc(var(--i) * 120ms + 250ms) both cubic-bezier(.2,.8,.2,1); }
    .anillo-hud { width: .8rem; height: .8rem; border-radius: 999px; border: 2px solid var(--x-iot); background: var(--x-tinta); box-shadow: 0 0 0 5px color-mix(in srgb, var(--x-iot) 18%, transparent); }
    .texto-hud { display: flex; flex-direction: column; padding: .3rem .6rem; border-radius: .4rem; background: var(--x-grafito); color: var(--x-tinta); font-size: .75rem; line-height: 1.3; white-space: nowrap; box-shadow: var(--x-sombra-1); }
    .texto-hud span { color: var(--x-tinta-suave); }
    @keyframes aparece { from { opacity: 0; transform: translate(-50%, -30%) scale(.9); } }

    /* Start AI */
    .espacio { background: var(--x-ai-fondo); }
    .tarjeta-oscura { padding: 1.5rem; border-radius: 1rem; background: var(--x-noche-2); box-shadow: 0 0 0 1px var(--x-vidrio-borde), var(--x-sombra-3); }
    .boton-oro { display: inline-flex; align-items: center; gap: .4rem; height: 2.75rem; padding: 0 1.1rem; border-radius: .625rem; background: var(--x-ai); color: var(--x-ai-fondo); font-weight: 700; cursor: pointer; box-shadow: var(--x-sombra-2); }
    .fotos-ai { box-shadow: 0 0 0 1px var(--x-vidrio-borde), var(--x-sombra-3); }
    .foto-ai { position: absolute; inset: 0; margin: 0; }
    .foto-ai:not(.primera) { opacity: 0; }
    .foto-ai figcaption { position: absolute; left: 1rem; bottom: 1rem; display: flex; flex-direction: column; gap: .15rem; padding: .75rem 1rem; border-radius: .625rem; background: var(--x-noche); color: var(--x-tinta-suave); font-size: .875rem; box-shadow: var(--x-sombra-2); }
    .foto-ai figcaption strong { color: var(--x-tinta); font-size: 1rem; }
    .item-tecnico { padding-top: 1rem; border-top: 1px solid var(--x-vidrio-borde); }

    /* Edifica */
    .edifica { background: var(--x-papel); }
    .boton-edifica { display: inline-flex; align-items: center; gap: .45rem; height: 2.875rem; padding: 0 1.25rem; border-radius: .625rem; background: var(--x-ed); color: var(--x-tinta); font-weight: 600; box-shadow: var(--x-sombra-2); transition: background .2s; }
    .boton-edifica:hover { background: var(--x-ed-2); }
    .grafica-ed { position: absolute; left: -45%; top: 18%; width: 150%; height: auto; z-index: 0; }
    .rejilla-ed { stroke: var(--x-ed); stroke-opacity: .08; }
    .area-ed { fill: var(--x-ed-2); opacity: .12; }
    .linea-ed { fill: none; stroke: var(--x-ed-sol); stroke-width: 4; stroke-linejoin: round; stroke-linecap: round; }
    .telefono-solo { position: relative; z-index: 1; width: min(78vw, 290px); aspect-ratio: 9 / 19.5; margin: 0; overflow: hidden; border-radius: 2.3rem; border: 8px solid var(--x-grafito); background: var(--x-grafito); box-shadow: 0 0 0 1px color-mix(in srgb, var(--x-tinta) 14%, transparent), var(--x-sombra-3); }

    /* DriveFlow: capturas reales que rotan */
    .telefono-escena { width: min(78vw, 290px); aspect-ratio: 9 / 19.5; }
    .telefono { position: absolute; inset: 0; margin: 0; overflow: hidden; border-radius: 2.3rem; border: 8px solid var(--x-noche-2); background: var(--x-noche-2); }
    .t-df { box-shadow: 0 0 0 1px var(--x-vidrio-borde), 0 30px 70px -20px var(--x-df); }
    .rotativo .telefono { opacity: 0; transform: translateY(14px) scale(.98); transition: opacity .7s, transform .7s cubic-bezier(.2,.8,.2,1); }
    .rotativo .telefono.visible { opacity: 1; transform: none; z-index: 2; }
    .puntos-df { position: absolute; left: 0; right: 0; bottom: -2.25rem; display: flex; justify-content: center; gap: .5rem; }
    .puntos-df button { width: .55rem; height: .55rem; border-radius: 999px; background: var(--x-tinta); opacity: .3; cursor: pointer; transition: opacity .3s, width .3s; }
    .puntos-df button.activo { opacity: 1; width: 1.6rem; }
    .driveflow { background: var(--x-df-fondo); }
    .chip-df { padding: .35rem .7rem; border-radius: .4rem; background: var(--x-noche-2); border: 1px solid var(--x-vidrio-borde); color: var(--x-tinta); font-size: .8125rem; }
    .formulario-df { max-width: 30rem; padding: 1.5rem; border-radius: 1rem; background: var(--x-papel); color: var(--x-grafito); box-shadow: var(--x-sombra-3); }
    .formulario-df p { color: var(--x-grafito-suave); }

    :focus-visible { outline: 2px solid var(--x-reactor); outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .punto-hud { animation: none; } .franja, .rotativo .telefono { transition: none; } }
  `,
})
export class Inicio {
  protected readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly propuesta = inject(ProposalService);
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });

  protected readonly marcas = MARCAS;
  protected readonly puntosKit = PUNTOS_KIT;
  protected readonly activosKit = ACTIVOS_KIT;
  protected readonly fotosAi = FOTOS_AI;
  protected readonly tecnico = TECNICO;
  protected readonly dfDatos = DF_DATOS;
  protected readonly referido = REFERIDO;
  /** Edifica del mismo ambiente: login y, al entrar, el checkout con el código de referido prellenado. */
  protected readonly urlEdifica = `${environment.edificaUrl}/login?redirect=${encodeURIComponent('/checkout?ref=' + REFERIDO)}&ref=${REFERIDO}`;
  protected readonly confianza = [
    { i: 'lock', t: 'Pago seguro', d: 'Tarjeta, PSE y Nequi con Wompi.' },
    { i: 'local_shipping', t: 'Envío a toda Colombia', d: 'Sigue tu pedido con su código.' },
    { i: 'menu_book', t: 'Manual incluido', d: 'Cada equipo trae su guía de uso.' },
    { i: 'verified_user', t: 'Garantía', d: 'Cambios y devoluciones según la ley.' },
  ];
  protected readonly capturasDf = [
    { src: '/marcas/driveflow/vehiculo.webp', alt: 'DriveFlow: tu moto con SOAT, tecnomecánica y licencia al día' },
    { src: '/marcas/driveflow/gps.webp', alt: 'DriveFlow: tu moto en el mapa con GPS en línea y encendido remoto' },
    { src: '/marcas/driveflow/inicio.webp', alt: 'DriveFlow: tus vehículos y próximos servicios' },
  ];

  protected readonly franja = signal(0);
  protected readonly sistema = signal(false);
  /** Captura visible de DriveFlow: rota sola cada 3,5 s. */
  protected readonly captura = signal(0);
  protected readonly desde = computed(() => {
    const gps = this.productos().filter((p) => p.categoria === 'GPS' && p.activos.includes('carro')).map((p) => p.precio);
    return gps.length ? Math.min(...gps) : 0;
  });
  protected readonly enPropuesta = computed(() => this.propuesta.proposalItems().some((i) => i.name === 'NEXUS'));

  constructor() {
    if (this.browser) {
      import('@google/model-viewer');
      const t = setInterval(() => this.captura.update((c) => (c + 1) % this.capturasDf.length), 3500);
      inject(DestroyRef).onDestroy(() => clearInterval(t));
    }
    momento(({ gsap, raiz }) => {
      const q = (s: string) => raiz.querySelector(s) as HTMLElement | null;
      const qa = (s: string) => raiz.querySelectorAll(s);
      gsap.from(q('.texto-hero'), { y: 24, opacity: 0, duration: 1.1, ease: 'expo.out' });
      // De lo inseguro a lo protegido: el hero queda fijo y la escena segura barre de derecha a izquierda.
      const portada = q('.portada');
      if (portada) {
        gsap.fromTo(portada, { '--corte': '100%' }, {
          '--corte': '0%', ease: 'none',
          scrollTrigger: { trigger: portada, start: 'top 52px', end: '+=80%', pin: true, scrub: 0.6 },
        });
        gsap.fromTo(q('.inseguro img'), { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
      }

      const mm = gsap.matchMedia();
      mm.add(ESCRITORIO, () => {
        // Start AI: las fotos se suceden mientras bajas por la sección.
        const fotos = Array.from(qa('.foto-ai')) as HTMLElement[];
        const tlAi = gsap.timeline({ scrollTrigger: { trigger: q('.espacio'), start: 'top 40%', end: 'bottom 60%', scrub: 0.6 } });
        // Cada foto entra mientras la anterior se va: nunca se ven dos leyendas a la vez.
        fotos.slice(1).forEach((f, i) => {
          tlAi.to(fotos[i], { opacity: 0, duration: 0.5, ease: 'power1.in' }, i * 1.2)
            .fromTo(f, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.7, ease: 'power1.out' }, i * 1.2 + 0.3);
        });
        // Banner de marcas: entran una tras otra.
        gsap.from(qa('.franja'), { yPercent: 10, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: q('.franjas'), start: 'top 85%' } });
      });
      // Las gráficas de Edifica se dibujan al entrar (también en móvil).
      qa('.linea-ed').forEach((l) => {
        const p = l as SVGPathElement;
        const largo = p.getTotalLength();
        gsap.fromTo(p, { strokeDasharray: largo, strokeDashoffset: largo }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: p.closest('svg'), start: 'top 85%' } });
      });
      gsap.from(qa('.item-tecnico'), { y: 20, opacity: 0, stagger: 0.07, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: q('.tecnico'), start: 'top 85%' } });
    });
  }

  protected readonly fotoInsegura = u('1571095839095-bd3dfb2449af', 2000);
  protected readonly fotoSegura = u('1791318554953-3b0cf0bb2992', 2000);

  protected agregarNexus(): void {
    if (this.enPropuesta()) return;
    this.propuesta.addItem({ name: 'NEXUS', price: 1500000, image: '', category: 'Sistemas Integrales', idCatalogo: 'ANG-01' });
  }
}
