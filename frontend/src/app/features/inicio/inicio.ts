import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CATALOGO_LOCAL, TiendaService } from '../../core/services/tienda.service';
import { ProposalService } from '../../core/services/proposal.service';
import { CopPipe, UiIcon } from '../../shared/ui';
import { ESCRITORIO, momento } from '../../core/motion/gsap';
import { RegistroForm } from '../ecosistema/ecosistema';
import { environment } from '../../../environments/environment';
import { Destello, Galaxia, Llamas, Plataforma, Reactor, Ruta, Sonda } from './arte';

/** Código de referido de Start IoT en AgentWallet (backend: agentwallet.codigo-referido). */
const REFERIDO = 'STARTIOT';

/** Las cuatro líneas: un banner de cuatro franjas verticales (el navbar dice lo mismo). */
const LINEAS = [
  { id: 'seguridad', nombre: 'Start IoT', titulo: 'Seguridad', frase: 'GPS, cámaras, control de acceso y alarmas para vehículos, hogares y operaciones.', dato: 'Hardware listo para conectar', clase: 'l-iot' },
  { id: 'automatizacion', nombre: 'Start AI', titulo: 'Automatización', frase: 'Agentes de IA, MCP y flujos n8n que ejecutan procesos de punta a punta.', dato: 'Software e IA para empresas', clase: 'l-ai' },
  { id: 'edifica', nombre: 'Edifica', titulo: 'Finanzas', frase: 'Finanzas personales con IA gobernada: metas, presupuesto y cuentas conectadas.', dato: 'App móvil', clase: 'l-ed' },
  { id: 'driveflow', nombre: 'DriveFlow', titulo: 'Movilidad', frase: 'Seguridad y control para tu moto: GPS, documentos y mantenimiento.', dato: 'Lista de espera abierta', clase: 'l-df' },
] as const;

/** Puntos de instalación que se encienden sobre el carro al activar el sistema. */
const PUNTOS_KIT = [
  { t: 'Rastreador GPS', d: 'Ubicación cada 10 s', x: 52, y: 40 },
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
 * Portada paraguas de Start (plan 3, 25 nov 2026). Público: ingenieros, empresarios y coordinadores logísticos.
 * Tono sobrio: IBM Plex Sans, colores sólidos, radios pequeños, profundidad con sombras en capas.
 * 1 · Hero: la frase a la izquierda y el reactor completo a la derecha.
 * 2 · Las cuatro líneas en un banner de franjas verticales (la del cursor se expande).
 * 3 · Seguridad (vitrina del kit), 4 · Automatización (galaxia y sonda), 5 · Edifica, 6 · DriveFlow.
 */
@Component({
  selector: 'app-inicio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterLink, CopPipe, UiIcon, RegistroForm, Reactor, Llamas, Galaxia, Sonda, Destello, Ruta, Plataforma],
  template: `
    <!-- 1 · Hero: frase a la izquierda, reactor completo a la derecha -->
    <section class="portada relative isolate overflow-hidden" aria-labelledby="titulo-hero">
      <div class="contenedor grid min-h-[calc(100svh-3.25rem)] items-center gap-10 py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div>
          <h1 id="titulo-hero" class="display titulo-hero">
            Tecnología que protege, automatiza y rinde cuentas.
          </h1>
          <p class="sub-hero mt-6 max-w-[50ch] text-[1.0625rem] leading-relaxed md:text-lg">
            Seguridad electrónica, automatización con IA, finanzas personales y movilidad conectada. Un mismo equipo de ingeniería detrás.
          </p>
          <div class="cta-hero mt-8 flex flex-wrap items-center gap-4">
            <a href="#lineas" class="boton-claro">Conoce las líneas</a>
            <a routerLink="/tienda" class="enlace-claro">Ver tienda<ui-icon name="chevron_right" [size]="18" /></a>
          </div>
        </div>
        <div class="escena mx-auto w-full max-w-[540px]">
          <sio-reactor class="reactor block aspect-square w-full" />
        </div>
      </div>
    </section>

    <!-- 2 · Las cuatro líneas: un banner de franjas verticales -->
    <section id="lineas" class="papel scroll-mt-14 pt-20 pb-24 md:pt-28" aria-labelledby="titulo-lineas">
      <div class="contenedor">
        <h2 id="titulo-lineas" class="display text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.1] text-[var(--x-grafito)]">Líneas de negocio</h2>
        <p class="mt-3 max-w-[60ch] text-[1.0625rem] text-[var(--x-grafito-suave)]">Cuatro soluciones operadas por Start, cada una con su propio producto, soporte y canal de venta.</p>
      </div>
      <ul class="franjas contenedor mt-10" aria-label="Líneas de negocio">
        @for (l of lineas; track l.id; let i = $index) {
          <li class="franja" [class]="l.clase" [class.activa]="franja() === i" (mouseenter)="franja.set(i)" (focusin)="franja.set(i)">
            <a [href]="'#' + l.id" class="franja-enlace">
              <span class="franja-arte" aria-hidden="true">
                @switch (l.id) {
                  @case ('seguridad') { <sio-llamas class="block h-full w-full" /> }
                  @case ('automatizacion') { <sio-galaxia class="absolute inset-0" /> }
                  @case ('edifica') { <sio-destello class="block h-full w-full" /> }
                  @case ('driveflow') { <sio-ruta class="block h-full w-full" /> }
                }
              </span>
              <span class="franja-texto">
                <span class="franja-marca">{{ l.nombre }}</span>
                <span class="display franja-titulo">{{ l.titulo }}</span>
                <span class="franja-frase">{{ l.frase }}</span>
                <span class="franja-pie"><span>{{ l.dato }}</span><ui-icon name="arrow_forward" [size]="18" /></span>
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
          <p class="marca-seccion"><span class="punto p-iot"></span>Start IoT · Seguridad</p>
          <h2 id="titulo-seguridad" class="display mt-3 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.08] text-[var(--x-grafito)]">Configura la seguridad de cada activo.</h2>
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

        <div class="vitrina relative" [class.activa]="sistema()" (pointermove)="luz($event)">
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
              <span class="barrido" aria-hidden="true"></span>
            }
            <sio-plataforma class="plataforma pointer-events-none absolute inset-x-[4%] bottom-[-2%] -z-10 block" />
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

    <!-- 4 · Automatización: galaxia y sonda -->
    <section id="automatizacion" class="espacio relative isolate scroll-mt-14 overflow-hidden py-24 md:py-32" aria-labelledby="titulo-ai">
      <sio-galaxia class="absolute inset-0 -z-10" />
      <div class="contenedor grid items-center gap-12 lg:grid-cols-2">
        <div>
          <p class="marca-seccion m-ai"><span class="punto p-ai"></span>Start AI · Automatización</p>
          <h2 id="titulo-ai" class="display mt-3 text-[clamp(1.9rem,3.8vw,3.25rem)] leading-[1.08] text-[var(--x-tinta)]">Automatiza tus procesos de forma escalable.</h2>
          <p class="mt-5 max-w-[46ch] text-lg leading-relaxed text-[var(--x-tinta-suave)]">Plataformas, harnesses, MCPs y flujos de n8n. <strong class="font-semibold text-[var(--x-ai)]">Crece 10x en 2027.</strong></p>

          <article class="nexus tarjeta-oscura mt-9" (pointermove)="luz($event)">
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
        <sio-sonda class="sonda mx-auto block w-full max-w-[540px]" />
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
          <img src="/marcas/edifica/edifica-logo.svg" alt="Edifica" class="h-9 w-auto" />
          <h2 id="titulo-edifica" class="display mt-6 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.1] text-[var(--x-ed)]">Tu libertad financiera, con una IA que rinde cuentas.</h2>
          <p class="mt-5 max-w-[46ch] text-lg leading-relaxed text-[var(--x-grafito-suave)]">
            App con inteligencia artificial y gobernanza sobre la IA: sigue tus finanzas personales, cumple tus metas y aprende a manejar tu dinero. Te aconseja y te guía; tú decides.
          </p>
          <div class="mt-8 flex flex-wrap items-center gap-4">
            <a [href]="urlEdifica" class="boton-edifica">Descarga la app<ui-icon name="download" [size]="18" /></a>
            <span class="text-sm text-[var(--x-grafito-suave)]">Llegas con el código <strong class="text-[var(--x-ed)]">{{ referido }}</strong></span>
          </div>
        </div>
        <div class="telefono-escena relative mx-auto">
          <sio-destello class="pointer-events-none absolute -top-16 -left-40 -z-10 block h-64 w-96 opacity-90" />
          @for (c of capturasEdifica; track c.src) {
            <figure class="telefono"><img [src]="c.src" [alt]="c.alt" loading="lazy" class="size-full object-cover object-top" /></figure>
          }
        </div>
      </div>
    </section>

    <!-- 6 · DriveFlow -->
    <section id="driveflow" class="driveflow relative isolate scroll-mt-14 overflow-hidden py-24 md:py-32" aria-labelledby="titulo-df">
      <sio-ruta class="pointer-events-none absolute right-0 bottom-0 -z-10 block h-[60%] w-[70%] opacity-50" />
      <div class="contenedor grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <img src="/marcas/driveflow/logo.png" alt="DriveFlow" class="logo-df -ml-3 h-20 w-auto" />
          <h2 id="titulo-df" class="display mt-4 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.1] text-[var(--x-tinta)]">Tu moto, conectada y protegida.</h2>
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
        <div class="relative min-h-[34rem]">
          <div class="moto absolute inset-0">
            @if (browser) {
              <model-viewer src="/3d/moto.glb" alt="Moto en 3D" auto-rotate rotation-per-second="12deg" camera-orbit="300deg 78deg 95%"
                interaction-prompt="none" disable-zoom shadow-intensity="1.2" exposure="0.9" environment-image="neutral" class="absolute inset-0 size-full"></model-viewer>
            }
          </div>
          <div class="telefono-escena absolute right-[6%] bottom-0 w-[min(46%,250px)]!">
            @for (c of capturasDf; track c.src) {
              <figure class="telefono t-df"><img [src]="c.src" [alt]="c.alt" loading="lazy" class="size-full object-cover object-top" /></figure>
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

    /* Hero */
    .portada { background: var(--x-noche); color: var(--x-tinta); }
    .titulo-hero { font-size: clamp(2.1rem, 4.4vw, 3.75rem); line-height: 1.08; max-width: 18ch; }
    .palabra { display: inline; }
    .sub-hero { color: var(--x-tinta-suave); }
    .boton-claro { display: inline-flex; align-items: center; height: 2.75rem; padding: 0 1.25rem; border-radius: .625rem; background: var(--x-tinta); color: var(--x-noche); font-weight: 600; box-shadow: var(--x-sombra-2); transition: transform .2s; }
    .boton-claro:hover { transform: translateY(-1px); }
    .enlace-claro { display: inline-flex; align-items: center; gap: .15rem; color: var(--x-reactor); font-weight: 500; }
    .enlace-claro.oro { color: var(--x-ai); }
    .enlace-claro:hover { text-decoration: underline; text-underline-offset: 4px; }

    /* Franjas: un solo banner, cuatro columnas de color sólido */
    .franjas { display: flex; gap: 6px; height: min(78vh, 640px); padding: 0; }
    .franja { flex: 1; min-width: 0; overflow: hidden; border-radius: .875rem; background: var(--fondo); box-shadow: var(--x-sombra-2); transition: flex .7s cubic-bezier(.2,.8,.2,1); }
    .franja.activa { flex: 2.2; }
    .l-iot { --fondo: var(--x-iot-fondo); --c: var(--x-iot-2); } .l-ai { --fondo: var(--x-ai-fondo); --c: var(--x-ai); }
    .l-ed { --fondo: var(--x-ed); --c: var(--x-ed-sol); } .l-df { --fondo: var(--x-df-fondo); --c: var(--x-df); }
    .franja-enlace { position: relative; display: flex; flex-direction: column; height: 100%; color: var(--x-tinta); }
    .franja-arte { position: relative; flex: 1; min-height: 0; opacity: .55; transition: opacity .6s; }
    .franja.activa .franja-arte { opacity: 1; }
    .franja-arte > * { height: 100%; }
    .franja-texto { display: flex; flex-direction: column; gap: .5rem; padding: 1.5rem 1.5rem 1.75rem; }
    .franja-marca { font-size: .8125rem; font-weight: 600; color: var(--c); }
    .franja-titulo { font-size: clamp(1.25rem, 2vw, 1.875rem); line-height: 1.1; }
    .franja-frase { max-width: 36ch; color: var(--x-tinta-suave); font-size: .9375rem; line-height: 1.5; max-height: 0; opacity: 0; overflow: hidden; transition: max-height .6s, opacity .4s; }
    .l-ed .franja-frase { color: var(--x-ed-3); }
    .franja.activa .franja-frase { max-height: 6rem; opacity: 1; }
    .franja-pie { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin-top: .5rem; padding-top: .75rem; border-top: 1px solid var(--x-vidrio-borde); font-size: .8125rem; color: var(--x-tinta-suave); }
    .franja-pie ui-icon { color: var(--c); }
    @media (max-width: 767px) {
      .franjas { flex-direction: column; height: auto; }
      .franja, .franja.activa { flex: none; }
      .franja-arte { height: 9rem; flex: none; opacity: .9; }
      .franja-frase { max-height: none; opacity: 1; }
    }

    .confianza { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.5rem; padding: 1.5rem 0 0; border-top: 1px solid var(--x-linea); }
    .confianza li { display: flex; gap: .75rem; align-items: flex-start; font-size: .875rem; color: var(--x-grafito-suave); line-height: 1.45; }
    .confianza strong { display: block; color: var(--x-grafito); font-weight: 600; }
    @media (max-width: 767px) { .confianza { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

    /* Seguridad */
    .marca-seccion { display: inline-flex; align-items: center; gap: .5rem; font-size: .875rem; font-weight: 600; color: var(--x-iot); }
    .m-ai { color: var(--x-ai); }
    .punto { width: .5rem; height: .5rem; border-radius: 999px; }
    .p-iot { background: var(--x-iot); } .p-ai { background: var(--x-ai); }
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
    .vitrina-3d model-viewer, .moto model-viewer { --poster-color: transparent; background: transparent; }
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
    .barrido { position: absolute; left: 0; right: 0; top: 0; height: 22%; background: var(--x-iot); opacity: .14; filter: blur(16px); animation: barrer 1.1s cubic-bezier(.6,0,.2,1) both; pointer-events: none; }
    @keyframes barrer { from { transform: translateY(-100%); opacity: .3; } to { transform: translateY(450%); opacity: 0; } }
    @keyframes aparece { from { opacity: 0; transform: translate(-50%, -30%) scale(.9); } }

    /* Automatización */
    .espacio { background: var(--x-ai-fondo); }
    .tarjeta-oscura { position: relative; padding: 1.5rem; border-radius: 1rem; overflow: hidden; isolation: isolate; background: var(--x-noche-2); box-shadow: 0 0 0 1px var(--x-vidrio-borde), var(--x-sombra-3); }
    .tarjeta-oscura::before { content: ''; position: absolute; z-index: -1; width: 300px; height: 300px; left: var(--mx, 50%); top: var(--my, 50%); transform: translate(-50%, -50%); border-radius: 50%; background: var(--x-ai); opacity: 0; filter: blur(70px); transition: opacity .3s; }
    .tarjeta-oscura:hover::before { opacity: .16; }
    .boton-oro { display: inline-flex; align-items: center; gap: .4rem; height: 2.75rem; padding: 0 1.1rem; border-radius: .625rem; background: var(--x-ai); color: var(--x-ai-fondo); font-weight: 700; cursor: pointer; box-shadow: var(--x-sombra-2); }
    .item-tecnico { padding-top: 1rem; border-top: 1px solid var(--x-vidrio-borde); }

    /* Edifica */
    .edifica { background: var(--x-papel); }
    .boton-edifica { display: inline-flex; align-items: center; gap: .45rem; height: 2.875rem; padding: 0 1.25rem; border-radius: .625rem; background: var(--x-ed); color: var(--x-tinta); font-weight: 600; box-shadow: var(--x-sombra-2); transition: background .2s; }
    .boton-edifica:hover { background: var(--x-ed-2); }

    /* Teléfonos con capturas reales: se abren en abanico con GSAP */
    .telefono-escena { width: min(100%, 280px); aspect-ratio: 9 / 19.5; }
    .telefono { position: absolute; inset: 0; margin: 0; overflow: hidden; border-radius: 2.2rem; border: 8px solid var(--x-grafito); background: var(--x-grafito); box-shadow: 0 0 0 1px color-mix(in srgb, var(--x-tinta) 14%, transparent), var(--x-sombra-3); }
    .telefono:nth-child(2) { z-index: 3; } .telefono:nth-child(3) { z-index: 2; } .telefono:nth-child(4) { z-index: 1; }
    .t-df { border-color: var(--x-noche-2); }
    .t-df:nth-child(1) { z-index: 3; } .t-df:nth-child(2) { z-index: 2; } .t-df:nth-child(3) { z-index: 1; }

    /* DriveFlow */
    .driveflow { background: var(--x-df-fondo); }
    .logo-df { mix-blend-mode: screen; }
    .chip-df { padding: .35rem .7rem; border-radius: .4rem; background: var(--x-noche-2); border: 1px solid var(--x-vidrio-borde); color: var(--x-tinta); font-size: .8125rem; }
    .formulario-df { max-width: 30rem; padding: 1.5rem; border-radius: 1rem; background: var(--x-papel); color: var(--x-grafito); box-shadow: var(--x-sombra-3); }
    .formulario-df p { color: var(--x-grafito-suave); }

    :focus-visible { outline: 2px solid var(--x-reactor); outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .barrido, .punto-hud { animation: none; } .franja { transition: none; } }
  `,
})
export class Inicio {
  protected readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly propuesta = inject(ProposalService);
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });

  protected readonly lineas = LINEAS;
  protected readonly puntosKit = PUNTOS_KIT;
  protected readonly activosKit = ACTIVOS_KIT;
  protected readonly tecnico = TECNICO;
  protected readonly dfDatos = DF_DATOS;
  protected readonly referido = REFERIDO;
  /** Edifica del mismo ambiente: login y, al entrar, el checkout con el código de referido prellenado. */
  protected readonly urlEdifica = `${environment.edificaUrl}/login?redirect=${encodeURIComponent('/checkout?ref=' + REFERIDO)}&ref=${REFERIDO}`;
  protected readonly capturasEdifica = [
    { src: '/marcas/edifica/inicio.webp', alt: 'Edifica: tu patrimonio y tu balance en la pantalla de inicio' },
    { src: '/marcas/edifica/home-dashboard_cuatro_cuentas.webp', alt: 'Edifica: tus cuentas y tarjetas conectadas' },
    { src: '/marcas/edifica/metas.webp', alt: 'Edifica: tus metas de ahorro' },
  ];
  protected readonly capturasDf = [
    { src: '/marcas/driveflow/vehiculo.webp', alt: 'DriveFlow: tu moto con SOAT, tecnomecánica y licencia al día' },
    { src: '/marcas/driveflow/gps.webp', alt: 'DriveFlow: tu moto en el mapa con GPS en línea y encendido remoto' },
    { src: '/marcas/driveflow/inicio.webp', alt: 'DriveFlow: tus vehículos y próximos servicios' },
  ];

  protected readonly confianza = [
    { i: 'lock', t: 'Pago seguro', d: 'Tarjeta, PSE y Nequi con Wompi.' },
    { i: 'local_shipping', t: 'Envío a toda Colombia', d: 'Sigue tu pedido con su código.' },
    { i: 'menu_book', t: 'Manual incluido', d: 'Cada equipo trae su guía de uso.' },
    { i: 'verified_user', t: 'Garantía', d: 'Cambios y devoluciones según la ley.' },
  ];
  /** Franja abierta del banner de líneas. */
  protected readonly franja = signal(0);
  /** Vitrina: muestra los puntos de instalación sobre el carro. */
  protected readonly sistema = signal(false);
  protected readonly desde = computed(() => {
    const gps = this.productos().filter((p) => p.categoria === 'GPS' && p.activos.includes('carro')).map((p) => p.precio);
    return gps.length ? Math.min(...gps) : 0;
  });
  protected readonly enPropuesta = computed(() => this.propuesta.proposalItems().some((i) => i.name === 'NEXUS'));

  constructor() {
    if (this.browser) import('@google/model-viewer');
    momento(({ gsap, raiz }) => {
      const q = (s: string) => raiz.querySelector(s) as HTMLElement | null;
      const qa = (s: string) => raiz.querySelectorAll(s);

      // Entrada del hero: la frase sube desde la oscuridad, luego el reactor enciende.
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .from(q('.titulo-hero'), { y: 24, opacity: 0, filter: 'blur(8px)', duration: 1.2 })
        .from([q('.sub-hero'), q('.cta-hero')], { y: 14, opacity: 0, stagger: 0.1, duration: 0.9 }, 0.5);

      const mm = gsap.matchMedia();
      mm.add(ESCRITORIO, () => {
        // El reactor se aleja un poco al bajar (paralaje sutil).
        gsap.to(q('.escena'), { yPercent: 12, scale: 0.94, ease: 'none', scrollTrigger: { trigger: q('.portada'), start: 'top top', end: 'bottom top', scrub: true } });
        // Franjas: suben una tras otra al entrar.
        gsap.from(qa('.franja'), { yPercent: 12, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: q('.franjas'), start: 'top 85%' } });
        // Teléfonos: las capturas se abren en abanico al bajar.
        qa('.telefono-escena').forEach((esc) => {
          const tels = esc.querySelectorAll('.telefono');
          gsap.fromTo(tels, { rotation: 0, xPercent: 0 }, {
            rotation: (i: number) => i * 6, xPercent: (i: number) => i * 20, yPercent: (i: number) => i * 3, ease: 'power2.out',
            scrollTrigger: { trigger: esc, start: 'top 80%', end: 'center 45%', scrub: 0.8 },
          });
        });
      });
      gsap.from(qa('.item-tecnico'), { y: 20, opacity: 0, stagger: 0.07, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: q('.tecnico'), start: 'top 85%' } });
    });
  }

  /** Luz que sigue al cursor dentro del componente. */
  protected luz(e: PointerEvent): void {
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }

  protected agregarNexus(): void {
    if (this.enPropuesta()) return;
    this.propuesta.addItem({ name: 'NEXUS', price: 1500000, image: '', category: 'Sistemas Integrales', idCatalogo: 'ANG-01' });
  }
}
