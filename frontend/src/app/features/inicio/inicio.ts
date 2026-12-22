import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Producto, TiendaService } from '../../core/services/tienda.service';
import { ProposalService } from '../../core/services/proposal.service';
import { ProductsService } from '../../core/services/products.service';
import { catchError, map, of } from 'rxjs';
import { CopPipe, LogoMarca, UiIcon } from '../../shared/ui';
import { ESCRITORIO, momento } from '../../core/motion/gsap';
import { RegistroForm } from '../ecosistema/ecosistema';
import { environment } from '../../../environments/environment';
import { EMPRESA } from '../../core/brand/empresa';
import { Plataforma } from './arte';

/** Código de referido de Start IoT en AgentWallet (backend: agentwallet.codigo-referido). */
const REFERIDO = 'STARTIOT';
const u = (id: string, w = 1800) => `https://images.unsplash.com/photo-${id}?w=${w}&q=72&auto=format&fit=crop`;

/** Banner de marcas: cuatro columnas sólidas, el logo es lo que se ve. */
const MARCAS = [
  { id: 'seguridad', link: '/tienda', logo: 'startiot', linea: 'Seguridad electrónica', frase: 'Ve, controla y protege lo tuyo desde el celular.', dato: 'Tienda y configurador 3D', clase: 'l-iot', foto: u('1558002038-1055907df827', 1200) },
  { id: 'automatizacion', link: '/servicios', logo: 'startai', linea: 'Automatización con IA', frase: 'Menos papeleo, más ventas: la IA hace el trabajo manual.', dato: 'Software para empresas', clase: 'l-ai', foto: u('1635859890085-ec8cb5466806', 1200) },
  { id: 'edifica', link: '/soluciones/edifica', logo: 'edifica', linea: 'Finanzas personales con IA', frase: 'Tu dinero con un plan y una IA que te rinde cuentas.', dato: 'App móvil', clase: 'l-ed', foto: '/marcas/edifica/alivio-cierre.webp' },
  { id: 'driveflow', link: '/soluciones/driveflow', logo: 'driveflow', linea: 'Movilidad conectada', frase: 'Tu moto ubicada, al día y protegida en una sola app.', dato: 'Lista de espera abierta', clase: 'l-df', foto: u('1774177897765-2f209360a38d', 1200) },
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

/** Start AI: lo que hoy se hace a mano y cómo queda automatizado. */
const CAMBIOS_AI = [
  { hoy: 'Digitas facturas y soportes uno por uno.', luego: 'La IA los lee, los valida y los registra en tu sistema.' },
  { hoy: 'Buscas un contrato entre carpetas y correos.', luego: 'Lo encuentras en segundos, con su historial y sus firmas.' },
  { hoy: 'Cotizas en Excel y respondes cuando puedes.', luego: 'Un agente cotiza y responde por WhatsApp, día y noche.' },
  { hoy: 'Armas el informe del mes copiando y pegando.', luego: 'El tablero se actualiza solo, con datos de hoy.' },
];

const TECNICO = [
  { t: 'Agentes de IA', d: 'Atienden, califican y hacen seguimiento por WhatsApp.' },
  { t: 'Lectura de documentos', d: 'Facturas, contratos y soportes pasan de papel a datos.' },
  { t: 'Respuestas con tus archivos', d: 'La IA consulta tus documentos (RAG), no inventa.' },
  { t: 'Flujos con n8n y MCP', d: 'Tus sistemas conectados y procesos que corren solos.' },
];

const DF_DATOS = [
  { i: 'my_location', t: 'Ubicación y seguridad', d: 'GPS en vivo, rutas y alertas si se mueve sin ti.' },
  { i: 'description', t: 'Papeles al día', d: 'SOAT, tecnomecánica, multas e impuestos con aviso.' },
  { i: 'build', t: 'Mantenimiento sin olvidos', d: 'Odómetro, gasolina y próximos servicios.' },
];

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
          <div class="momentos">
            <div class="momento-inseguro">
              <h1 id="titulo-hero" class="display titulo-hero">Basta un descuido para perder lo que te costó años.</h1>
              <p class="bajada-hero">Tu carro en la calle, tu casa sola, tu negocio de noche. Quien quiere llevárselo ya sabe a qué hora no estás mirando.</p>
            </div>
            <div class="momento-seguro" aria-hidden="true">
              <p class="display titulo-hero">Protege lo que más quieres. Y vuelve a dormir tranquilo.</p>
              <p class="bajada-hero">Ubicas tu carro, ves tu casa y recibes la alerta antes de que pase algo. Desde tu celular, a cualquier hora, con equipos que respaldamos nosotros.</p>
            </div>
          </div>
          <div class="mt-8 flex flex-wrap items-center gap-4">
            <a routerLink="/personaliza" class="boton-claro"><ui-icon name="shield" [size]="18" />Protege tus activos</a>
            <a href="#lineas" class="boton-vidrio">Mira las 4 soluciones</a>
          </div>
          <nav class="atajos" aria-label="Ir directo a otra línea">
            <span>¿Buscas otra cosa?</span>
            <a routerLink="/servicios">Automatiza tu empresa</a>
            <a routerLink="/soluciones/edifica">Ordena tus finanzas</a>
            <a routerLink="/soluciones/driveflow">Tu moto con DriveFlow</a>
          </nav>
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
            <a [routerLink]="m.link" class="franja-enlace" [attr.aria-label]="m.linea">
              <img [src]="m.foto" alt="" class="franja-foto" />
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
          <h2 id="titulo-seguridad" class="display mt-5 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.08] text-[var(--x-grafito)]">Mira en 3D dónde va cada equipo, antes de comprar.</h2>
          <p class="mt-4 max-w-[44ch] text-[1.0625rem] leading-relaxed text-[var(--x-grafito-suave)]">
            Eliges qué proteger, ves el punto exacto donde va cada equipo y lo que necesita para funcionar. Pagas solo lo que tu activo necesita y cada equipo llega con su manual paso a paso.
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
            <a routerLink="/personaliza" class="boton-oscuro">Arma tu kit en 3D</a>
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
              <ui-icon [name]="sistema() ? 'visibility_off' : 'my_location'" [size]="18" />{{ sistema() ? 'Ocultar dónde va cada equipo' : 'Ver dónde va cada equipo' }}
            </button>
            @if (desde()) {
              <a routerLink="/tienda/gps" class="oferta">
                <span class="text-[var(--x-grafito-suave)]">Rastreador GPS desde</span>
                <strong class="tnum">{{ desde() | cop }}</strong>
                <ui-icon name="arrow_forward" [size]="18" />
              </a>
            } @else {
              <a routerLink="/tienda/gps" class="oferta"><span>Ver rastreadores GPS</span><ui-icon name="arrow_forward" [size]="18" /></a>
            }
          </div>
        </div>
      </div>
    </section>

    <!-- 4 · Start AI: el papeleo manual de fondo y la salida automatizada -->
    <section id="automatizacion" class="espacio relative isolate scroll-mt-14 overflow-hidden" aria-labelledby="titulo-ai">
      <figure class="fondo-ai" aria-hidden="true"><img [src]="fotoPapeleo" alt="" loading="lazy" /></figure>
      <div class="velo-ai" aria-hidden="true"></div>
      <div class="contenedor relative py-24 md:py-32">
        <div class="grid items-start gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div>
            <sio-logo marca="startai" class="h-20!" />
            <h2 id="titulo-ai" class="display mt-6 text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.05] text-[var(--x-tinta)]">Tu equipo no se contrató para pasar papeles.</h2>
            <p class="mt-5 max-w-[50ch] text-lg leading-relaxed text-[var(--x-tinta-suave)]">
              Facturas digitadas a mano, contratos perdidos en el correo, cotizaciones en un Excel que nadie actualiza. Cada hora de papeleo es una hora que no vendes.
              Automatizamos tu gestión documental y tus procesos repetitivos con software e IA, a la medida de tu operación.
            </p>
            <div class="mt-8 flex flex-wrap items-center gap-4">
              <a routerLink="/servicios" fragment="diagnostico" class="boton-oro"><ui-icon name="event_available" [size]="18" />Pide tu diagnóstico</a>
              <a routerLink="/modulos" class="enlace-claro oro">Ver módulos y precios<ui-icon name="chevron_right" [size]="18" /></a>
            </div>
          </div>

          <ol class="cambios" aria-label="Del papeleo manual a la operación automatizada">
            @for (c of cambiosAi; track c.hoy) {
              <li class="cambio">
                <p class="cambio-hoy"><ui-icon name="description" [size]="18" />{{ c.hoy }}</p>
                <p class="cambio-luego"><ui-icon name="bolt" [size]="18" />{{ c.luego }}</p>
              </li>
            }
          </ol>
        </div>

        <div class="mt-16 grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <article class="tarjeta-oscura">
            <div class="flex items-baseline justify-between gap-4">
              <h3 class="display text-2xl text-[var(--x-tinta)]">NEXUS</h3>
              <span class="text-sm text-[var(--x-ai-claro)]">El más pedido</span>
            </div>
            <p class="mt-2 max-w-[52ch] text-[var(--x-tinta-suave)]">El centro de tu operación: CRM con IA, agentes que atienden por WhatsApp, documentos que se leen y se archivan solos y leads asignados sin que nadie los reparta.</p>
            @if (nexus(); as n) {
              <p class="tnum mt-4 text-[var(--x-tinta)]"><span class="font-semibold">{{ (n.setupFee ?? n.price) | cop }}</span> de implementación@if (n.monthlyFee) { y <span class="font-semibold">{{ n.monthlyFee | cop }}</span> al mes}</p>
            }
            <div class="mt-5 flex flex-wrap items-center gap-4">
              @if (nexus()) {
              <button type="button" class="boton-oro" (click)="agregarNexus()">
                <ui-icon [name]="enPropuesta() ? 'check' : 'add'" [size]="18" />{{ enPropuesta() ? 'En tu propuesta' : 'Agregar a mi propuesta' }}
              </button>
              } @else {
                <a routerLink="/contacto" class="enlace-claro oro">Consultar disponibilidad de NEXUS</a>
              }
              @if (enPropuesta()) {
                <a routerLink="/billing" class="enlace-claro oro">Ver mi propuesta<ui-icon name="chevron_right" [size]="18" /></a>
              }
            </div>
          </article>
          <dl class="tecnico grid gap-x-8 gap-y-5 sm:grid-cols-2">
            @for (t of tecnico; track t.t) {
              <div class="item-tecnico">
                <dt class="font-semibold text-[var(--x-tinta)]">{{ t.t }}</dt>
                <dd class="mt-1 text-sm leading-relaxed text-[var(--x-tinta-suave)]">{{ t.d }}</dd>
              </div>
            }
          </dl>
        </div>
      </div>
    </section>

    <!-- 5 · Edifica: del fin de mes angustiado a las metas con fecha -->
    <section id="edifica" class="edifica relative scroll-mt-14 overflow-hidden" aria-labelledby="titulo-edifica">
      <div class="contenedor grid items-center gap-12 pt-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:pt-32">
        <div>
          <sio-logo marca="edifica" [claro]="false" class="h-12!" />
          <h2 id="titulo-edifica" class="display mt-6 text-[clamp(2rem,4vw,3.25rem)] leading-[1.06] text-[var(--x-ed)]">Que el fin de mes deje de darte miedo.</h2>
          <p class="mt-5 max-w-[48ch] text-lg leading-relaxed text-[var(--x-grafito-suave)]">
            Edifica junta tus cuentas, te dice en qué se va tu plata y arma contigo un plan para tus metas. Su asistente con IA te explica cada número y te aconseja; tú decides, siempre.
          </p>
          <ul class="beneficios-ed mt-6">
            @for (b of beneficiosEd; track b) { <li><ui-icon name="check_circle" [size]="20" />{{ b }}</li> }
          </ul>
          <div class="mt-8 flex flex-wrap items-center gap-4">
            <a [href]="urlEdifica" class="boton-edifica">Crea tu cuenta en Edifica<ui-icon name="arrow_forward" [size]="18" /></a>
            <span class="text-sm text-[var(--x-grafito-suave)]">Por venir de Start usas el código <strong class="text-[var(--x-ed)]">{{ referido }}</strong> al crear tu plan</span>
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

      <ol class="contenedor relato-ed py-20 md:py-24" aria-label="Cómo cambia tu mes con Edifica">
        @for (r of relatoEd; track r.foto) {
          <li class="paso-ed">
            <img [src]="r.foto" [alt]="r.alt" loading="lazy" class="foto-ed" />
            <div class="texto-ed">
              <span class="etapa-ed">{{ r.etapa }}</span>
              <p class="frase-ed">{{ r.frase }}</p>
            </div>
          </li>
        }
      </ol>
    </section>

    <!-- 6 · DriveFlow: campaña de expectativa -->
    <section id="driveflow" class="driveflow relative isolate scroll-mt-14 overflow-hidden py-24 md:py-32" aria-labelledby="titulo-df">
      <div class="contenedor grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <sio-logo marca="driveflow" class="h-14!" />
          <h2 id="titulo-df" class="display mt-6 text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.1] text-[var(--x-tinta)]">Tu moto ubicada, al día y protegida.</h2>
          <p class="mt-5 max-w-[48ch] text-lg leading-relaxed text-[var(--x-tinta-suave)]">Sabes dónde está, cuándo vence el SOAT y cuándo le toca mantenimiento, sin carpetas ni recordatorios sueltos.</p>
          <ul class="mt-6 grid gap-3" aria-label="Lo que ves en DriveFlow">
            @for (d of dfDatos; track d.t) {
              <li class="chip-df"><ui-icon [name]="d.i" [size]="20" /><span><strong>{{ d.t }}</strong>{{ d.d }}</span></li>
            }
          </ul>
          <div class="formulario-df mt-8">
            <h3 class="text-lg font-semibold">Únete a la lista de espera</h3>
            <p class="mt-1 text-sm">Te escribimos apenas abramos, antes que a nadie.</p>
            <div class="mt-4" data-brand="driveflow"><app-registro-form linea="driveflow" boton="Unirme a la lista de espera" gracias="¡Listo! Estás en la lista. Te escribimos apenas abramos." /></div>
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
    .titulo-hero { font-size: clamp(2.3rem, 5vw, 4.5rem); line-height: 1.04; max-width: 15ch; }
    .momentos { display: grid; }
    .atajos { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem 1.25rem; margin-top: 1.5rem; font-size: .9375rem; color: var(--x-tinta); opacity: .9; }
    .atajos span { color: var(--x-tinta-suave); }
    .atajos a { display: inline-flex; align-items: center; min-height: 2.75rem; font-weight: 600; text-decoration: underline; text-underline-offset: 4px; text-decoration-color: color-mix(in srgb, var(--x-tinta) 40%, transparent); }
    .atajos a:hover { text-decoration-color: var(--x-tinta); }
    .momentos > div { grid-area: 1 / 1; }
    .momento-seguro { opacity: 0; visibility: hidden; }
    .bajada-hero { margin-top: 1.5rem; max-width: 48ch; font-size: clamp(1.0625rem, 1.4vw, 1.25rem); line-height: 1.6; color: var(--x-tinta); opacity: .88; }
    .boton-claro { display: inline-flex; align-items: center; gap: .5rem; height: 2.875rem; padding: 0 1.3rem; border-radius: .625rem; background: var(--x-tinta); color: var(--x-noche); font-weight: 600; box-shadow: var(--x-sombra-2); transition: transform .2s; }
    .boton-claro:hover { transform: translateY(-1px); }
    .boton-vidrio { display: inline-flex; align-items: center; height: 2.875rem; padding: 0 1.2rem; border-radius: .625rem; background: var(--x-noche); color: var(--x-tinta); font-weight: 600; box-shadow: 0 0 0 1px var(--x-vidrio-borde); }
    .enlace-claro { display: inline-flex; align-items: center; gap: .15rem; color: var(--x-reactor); font-weight: 500; }
    .enlace-claro.oro { color: var(--x-ai-claro); }
    .enlace-claro:hover { text-decoration: underline; text-underline-offset: 4px; }

    /* Banner de marcas */
    .franjas { display: flex; gap: 6px; height: min(70vh, 560px); padding: 0; }
    .franja { flex: 1; min-width: 0; overflow: hidden; border-radius: .875rem; background: var(--fondo); box-shadow: var(--x-sombra-2); transition: flex .7s cubic-bezier(.2,.8,.2,1); }
    .franja.activa { flex: 1.7; }
    .l-iot { --fondo: var(--x-iot-fondo); --c: var(--x-iot-2); } .l-ai { --fondo: var(--x-ai-fondo); --c: var(--x-ai-claro); }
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
    .oferta { display: inline-flex; min-height: 2.75rem; align-items: center; gap: .5rem; font-size: .9375rem; color: var(--x-grafito); }
    .oferta strong { font-size: 1.125rem; }
    .oferta:hover strong { color: var(--x-iot); }
    .punto-hud { position: absolute; transform: translate(-50%, -50%); display: flex; align-items: center; gap: .5rem; animation: aparece .5s calc(var(--i) * 120ms + 250ms) both cubic-bezier(.2,.8,.2,1); }
    .anillo-hud { width: .8rem; height: .8rem; border-radius: 999px; border: 2px solid var(--x-iot); background: var(--x-tinta); box-shadow: 0 0 0 5px color-mix(in srgb, var(--x-iot) 18%, transparent); }
    .texto-hud { display: flex; flex-direction: column; padding: .3rem .6rem; border-radius: .4rem; background: var(--x-grafito); color: var(--x-tinta); font-size: .75rem; line-height: 1.3; white-space: nowrap; box-shadow: var(--x-sombra-1); }
    .texto-hud span { color: var(--x-tinta-suave); }
    @keyframes aparece { from { opacity: 0; transform: translate(-50%, -30%) scale(.9); } }

    /* Start AI */
    .espacio { background: var(--x-ai-fondo); }
    .fondo-ai { position: absolute; inset: 0; margin: 0; z-index: -2; overflow: hidden; }
    .fondo-ai img { width: 100%; height: 100%; object-fit: cover; object-position: 70% 50%; }
    .velo-ai { position: absolute; inset: 0; z-index: -1; background: var(--x-ai-fondo); opacity: .74; }
    .tarjeta-oscura { padding: 1.75rem; border-radius: 1rem; background: var(--x-ai-fondo); box-shadow: 0 0 0 1px color-mix(in srgb, var(--x-ai-claro) 35%, transparent), var(--x-sombra-3); }
    .boton-oro { display: inline-flex; align-items: center; gap: .45rem; height: 2.875rem; padding: 0 1.2rem; border-radius: .625rem; background: var(--x-ai); color: var(--x-tinta); font-weight: 600; cursor: pointer; box-shadow: var(--x-sombra-2); transition: background .2s, color .2s; }
    .boton-oro:hover { background: var(--x-ai-claro); color: var(--x-ai-fondo); }
    .cambios { display: grid; gap: .75rem; }
    .cambio { display: grid; grid-template-columns: 1fr 1fr; border-radius: .875rem; overflow: hidden; box-shadow: 0 0 0 1px var(--x-vidrio-borde); }
    .cambio p { display: flex; gap: .6rem; align-items: flex-start; padding: 1rem 1.1rem; font-size: .9375rem; line-height: 1.45; }
    .cambio ui-icon { flex: none; margin-top: .1rem; }
    .cambio-hoy { background: var(--x-noche); color: var(--x-tinta-suave); }
    .cambio-luego { background: var(--x-ai); color: var(--x-tinta); font-weight: 500; }
    @media (max-width: 639px) { .cambio { grid-template-columns: 1fr; } }
    .item-tecnico { padding-top: 1rem; border-top: 1px solid var(--x-vidrio-borde); }

    /* Edifica */
    .edifica { background: var(--x-papel); }
    .boton-edifica { display: inline-flex; align-items: center; gap: .45rem; height: 2.875rem; padding: 0 1.25rem; border-radius: .625rem; background: var(--x-ed); color: var(--x-tinta); font-weight: 600; box-shadow: var(--x-sombra-2); transition: background .2s; }
    .boton-edifica:hover { background: var(--x-ed-2); }
    .grafica-ed { position: absolute; left: -45%; top: 18%; width: 150%; height: auto; z-index: 0; }
    .beneficios-ed { display: grid; gap: .6rem; }
    .beneficios-ed li { display: flex; gap: .6rem; align-items: flex-start; color: var(--x-grafito); font-size: 1rem; }
    .beneficios-ed ui-icon { color: var(--x-ed-2); flex: none; }
    .relato-ed { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
    .paso-ed { position: relative; overflow: hidden; border-radius: 1rem; aspect-ratio: 4 / 5; background: var(--x-ed); box-shadow: var(--x-sombra-2); }
    .foto-ed { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .paso-ed:first-child .foto-ed { filter: grayscale(.6); }
    .texto-ed { position: absolute; left: .75rem; right: .75rem; bottom: .75rem; padding: 1rem 1.1rem; border-radius: .75rem; background: var(--x-ed); color: var(--x-tinta); }
    .paso-ed:first-child .texto-ed { background: var(--x-grafito); }
    .etapa-ed { font-size: .8125rem; font-weight: 600; color: var(--x-ed-sol); }
    .paso-ed:first-child .etapa-ed { color: var(--x-tinta-suave); }
    .frase-ed { margin-top: .25rem; font-size: 1.0625rem; font-weight: 600; line-height: 1.35; }
    @media (max-width: 767px) { .relato-ed { grid-template-columns: 1fr; } .paso-ed { aspect-ratio: 4 / 3.4; } }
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
    .puntos-df { position: absolute; left: 0; right: 0; bottom: -3rem; display: flex; justify-content: center; }
    /* Área táctil de 44 px; el punto visible es el ::after. */
    .puntos-df button { display: grid; place-items: center; min-width: 2.75rem; height: 2.75rem; cursor: pointer; }
    .puntos-df button::after { content: ''; width: .55rem; height: .55rem; border-radius: 999px; background: var(--x-tinta); opacity: .3; transition: opacity .3s, width .3s; }
    .puntos-df button.activo::after { opacity: 1; width: 1.6rem; }
    .driveflow { background: var(--x-df-fondo); }
    .chip-df { display: flex; gap: .75rem; align-items: flex-start; color: var(--x-tinta-suave); font-size: .9375rem; line-height: 1.45; }
    .chip-df ui-icon { color: var(--x-df-2); flex: none; margin-top: .1rem; }
    .chip-df strong { display: block; color: var(--x-tinta); font-weight: 600; }
    .formulario-df { max-width: 30rem; padding: 1.5rem; border-radius: 1rem; background: var(--x-papel); color: var(--x-grafito); box-shadow: var(--x-sombra-3); }
    .formulario-df p { color: var(--x-grafito-suave); }

    :focus-visible { outline: 2px solid var(--x-reactor); outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { .punto-hud { animation: none; } .franja, .rotativo .telefono { transition: none; } }
  `,
})
export class Inicio {
  protected readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly propuesta = inject(ProposalService);
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: [] as Producto[] });

  protected readonly marcas = MARCAS;
  protected readonly puntosKit = PUNTOS_KIT;
  protected readonly activosKit = ACTIVOS_KIT;
  protected readonly cambiosAi = CAMBIOS_AI;
  protected readonly beneficiosEd = [
    'Todas tus cuentas y tarjetas en un solo lugar.',
    'Presupuesto que se ajusta a cómo gastas de verdad.',
    'Metas con fecha y cuánto ahorrar cada mes.',
  ];
  /** Fotos de la landing de Edifica (Unsplash; créditos en AgentWallet/landing-web/public/fotos/*.json). */
  protected readonly relatoEd = [
    { foto: '/marcas/edifica/dolor-facturas.webp', alt: 'Hombre preocupado revisando facturas en la cocina', etapa: 'Antes', frase: 'Las facturas llegan juntas y no sabes cuál pagar primero.' },
    { foto: '/marcas/edifica/consulta-asistente.webp', alt: 'Mujer sonriendo mientras consulta su celular', etapa: 'Con Edifica', frase: 'Preguntas «¿me alcanza?» y la IA te responde con tus números.' },
    { foto: '/marcas/edifica/calma-celular.webp', alt: 'Mujer tranquila revisando su celular en unas escaleras', etapa: 'Después', frase: 'Cierras el mes con plata ahorrada y una meta más cerca.' },
  ];
  /** Manos revisando hojas y hojas sobre el escritorio (Unsplash, licencia libre). */
  protected readonly fotoPapeleo = u('1635859890085-ec8cb5466806', 2000);
  protected readonly tecnico = TECNICO;
  protected readonly dfDatos = DF_DATOS;
  protected readonly referido = REFERIDO;
  /** Edifica del mismo ambiente: login y, al entrar, el checkout con el código de referido prellenado. */
  protected readonly urlEdifica = `${environment.edificaUrl}/login?redirect=${encodeURIComponent('/checkout?ref=' + REFERIDO)}&ref=${REFERIDO}`;
  protected readonly confianza = [
    // El pago en línea está bloqueado (IOT-CAT-03): no se promete Wompi hasta que se habilite.
    { i: 'chat', t: 'Pides por WhatsApp', d: 'Te confirmamos la fecha de entrega y cómo pagar.' },
    { i: 'local_shipping', t: 'Envío a toda Colombia', d: 'Sigue tu pedido con su código.' },
    { i: 'apartment', t: 'Empresa colombiana', d: `${EMPRESA.razonSocial} · NIT ${EMPRESA.nit}` },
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
  /** NEXUS desde el catálogo de Start AI en la base de datos (precio y mensualidad no se escriben en el front). */
  protected readonly nexus = toSignal(
    inject(ProductsService).getProductosPublicados().pipe(map((r) => r.data?.find((p) => p.idCatalogo === 'ANG-01')), catchError(() => of(undefined))),
  );
  protected readonly enPropuesta = computed(() => this.propuesta.proposalItems().some((i) => i.idCatalogo === 'ANG-01'));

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
        const tl = gsap.timeline({ scrollTrigger: { trigger: portada, start: 'top 52px', end: '+=90%', pin: true, scrub: 0.6 } });
        tl.fromTo(portada, { '--corte': '100%' }, { '--corte': '0%', ease: 'none', duration: 1 }, 0)
          // El mensaje cambia con la escena: primero el riesgo, luego la calma.
          .to(q('.momento-inseguro'), { autoAlpha: 0, y: -16, duration: 0.3, ease: 'power1.in' }, 0.3)
          .fromTo(q('.momento-seguro'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power1.out' }, 0.55)
          .set(q('.momento-seguro'), { attr: { 'aria-hidden': 'false' } }, 0.6)
          .set(q('.momento-inseguro'), { attr: { 'aria-hidden': 'true' } }, 0.6);
        gsap.fromTo(q('.inseguro img'), { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
      }

      const mm = gsap.matchMedia();
      mm.add(ESCRITORIO, () => {
        // Start AI: el papeleo de fondo se aleja lento mientras bajas.
        gsap.fromTo(q('.fondo-ai img'), { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: q('.espacio'), start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.from(qa('.cambio'), { x: 24, opacity: 0, stagger: 0.12, duration: 0.8, ease: 'expo.out', scrollTrigger: { trigger: q('.cambios'), start: 'top 80%' } });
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
    const n = this.nexus();
    if (!n || this.enPropuesta()) return;
    this.propuesta.addItem({ name: n.name, price: n.setupFee ?? n.price, image: '', category: 'Sistemas Integrales', idCatalogo: n.idCatalogo });
  }
}
