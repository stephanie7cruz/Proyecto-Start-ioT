import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CATALOGO_LOCAL, Producto, TiendaService } from '../../core/services/tienda.service';
import { aTarjeta } from '../tienda/tienda';
import { CopPipe, UiButton, UiIcon, UiProductCard } from '../../shared/ui';
import { ACTIVOS, ActivoId, cld } from '../personaliza/configurador.data';
import { FOTOS } from '../personaliza/fotos';
import { Personaliza } from '../personaliza/personaliza';
import { ESCRITORIO, momento } from '../../core/motion/gsap';

/** Las tres caras del mundo bajo control (con personas): hogar, logística y empresa con personal en ruta. */
const TRIPTICO = [
  {
    id: 'hogar', titulo: 'En tu casa', imagen: FOTOS.u_hogar.src, pos: '50% 40%', alt: 'Una mamá abraza a su hija junto a su perro en el patio',
    estados: [
      { icono: 'school', texto: 'Sofía llegó a casa · 4:05 p. m.' },
      { icono: 'lock', texto: 'Puerta principal cerrada' },
      { icono: 'pets', texto: 'Tu perro, en el patio' },
    ],
  },
  {
    id: 'logistica', titulo: 'En tu operación', imagen: FOTOS.u_logistica.src, pos: '60% 88%', alt: 'Un operador revisa en sus pantallas el mapa de sus camiones',
    estados: [
      { icono: 'task_alt', texto: 'Entrega N.º 128 confirmada' },
      { icono: 'local_shipping', texto: 'Camión 3 · en ruta · 62 km/h' },
      { icono: 'power_settings_new', texto: 'Furgón 2 · motor apagado' },
    ],
  },
  {
    id: 'ruta', titulo: 'Con tu equipo en ruta', imagen: FOTOS.u_ruta.src, pos: '50% 50%', alt: 'Una vendedora registra la visita en su tableta frente a la estantería de una tienda',
    estados: [
      { icono: 'storefront', texto: 'Laura · visita 12 de 15' },
      { icono: 'route', texto: 'Ruta norte al día' },
      { icono: 'person_pin_circle', texto: 'Carlos llegó al cliente' },
    ],
  },
];

/** Para qué protege cada quien: el servicio, no el objeto. */
const SEGMENTOS: { activo: ActivoId; titulo: string; para: string; imagen: string }[] = [
  { activo: 'carro', titulo: 'Tu camioneta familiar', para: 'Si alguien la mueve, tu celular se entera primero.', imagen: FOTOS.u_familia.src },
  { activo: 'moto', titulo: 'El domiciliario y su moto', para: 'Moto rastreada, jornada asegurada.', imagen: FOTOS.u_domiciliario.src },
  { activo: 'camion', titulo: 'Tus camiones de reparto', para: 'Ruta vista, entrega lista.', imagen: FOTOS.u_reparto.src },
  { activo: 'personas', titulo: 'Tus vendedores TAT y mercaderistas', para: 'Cada visita marcada, cada ruta cumplida.', imagen: FOTOS.u_vendedoras.src },
  { activo: 'carga', titulo: 'Tu mercancía en carretera', para: 'Del cargue al descargue, siempre a la vista.', imagen: FOTOS.u_tractos.src },
  { activo: 'mascotas', titulo: 'Tu perro suelto en la finca', para: 'Si se va muy lejos, tú te enteras.', imagen: FOTOS.u_perro.src },
  { activo: 'finca', titulo: 'Tu finca, vigilada', para: 'Potrero con sensor, ganado sin temor.', imagen: FOTOS.u_finca.src },
  { activo: 'casa', titulo: 'Tu casa, a la vista', para: 'Casa con cámara, familia tranquila.', imagen: FOTOS.u_casa.src },
  { activo: 'flotas', titulo: 'Toda tu flota', para: 'Flota en pantalla, operación que no falla.', imagen: FOTOS.u_flota.src },
  { activo: 'negocio', titulo: 'Tu local', para: 'Local vigilado, negocio cuidado.', imagen: ACTIVOS.find((a) => a.id === 'negocio')!.imagen },
];

const PASOS = [
  { icono: 'touch_app', titulo: 'Elige qué proteger', texto: 'Tu camioneta, tu moto, tus camiones, tu equipo en ruta, tu casa o tu finca.' },
  { icono: '3d_rotation', titulo: 'Mira dónde va cada equipo', texto: 'Gira tu vehículo en 3D: cada equipo aparece en su lugar, con lo que necesita para funcionar.' },
  { icono: 'shield', titulo: 'Guarda tu escudo y paga', texto: 'Te llega listo para conectar, con sus manuales de uso.' },
];

/**
 * Inicio de Start IoT (plan del 22 nov 2026): vende seguridad y lleva a «Crea tu escudo de seguridad».
 * 1 · Dos mundos con personas: de noche y sin saber; luego el tríptico bajo control (hogar, logística, equipo en
 *     ruta), con GSAP y fijo mientras bajas en escritorio.
 * 2 · Una sola sección: los 3 pasos se explican mientras pasan los segmentos orientados al servicio.
 * 3 · La herramienta completa. 4 · Lo más pedido y manuales.
 * Sin GSAP o con reduced-motion se ve el mundo bajo control y todo es legible.
 */
@Component({
  selector: 'app-inicio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CopPipe, Personaliza, UiButton, UiIcon, UiProductCard],
  template: `
    <!-- 1 · Dos mundos -->
    <section class="banner relative isolate overflow-hidden bg-[var(--p-slate-950)] text-white">
      <div class="relative h-[min(94svh,860px)] min-h-[620px]">
        <div class="mundo-b absolute inset-0 grid grid-rows-3 gap-1 lg:grid-cols-3 lg:grid-rows-1">
          @for (t of triptico; track t.id) {
            <figure class="panel relative m-0 overflow-hidden">
              <img [src]="t.imagen" [alt]="t.alt" [style.object-position]="t.pos" class="absolute inset-0 size-full object-cover" />
              <div class="velo-panel absolute inset-0" aria-hidden="true"></div>
              <figcaption class="absolute top-space-sm left-space-sm flex flex-col items-start gap-space-xs lg:top-24 lg:left-space-md">
                <span class="rounded-full bg-[var(--sys-scrim)] px-space-sm py-0.5 text-label-md font-semibold">{{ t.titulo }}</span>
                <ul class="estados flex flex-col gap-1 max-lg:hidden">
                  @for (e of t.estados; track e.texto) {
                    <li class="placa-clara flex items-center gap-space-xs rounded-full bg-surface px-space-sm py-1 text-label-md text-fg shadow-elev-2">
                      <ui-icon [name]="e.icono" [size]="16" class="text-success" />{{ e.texto }}
                    </li>
                  }
                </ul>
              </figcaption>
            </figure>
          }
        </div>

        <!-- Mundo inseguro (encima; se va al bajar) -->
        <div class="mundo-a absolute inset-0">
          <!-- A plena luz y sin velo: la escena del robo se tiene que ver -->
          <img [src]="inseguro" alt="Asiento de un carro cubierto de vidrios: le rompieron la ventana para robarlo" class="foto-robo absolute inset-0 size-full object-cover object-[50%_60%]" fetchpriority="high" />
          <ul class="alerta pointer-events-none absolute top-[14%] right-[5%] flex flex-col items-end gap-space-xs" aria-hidden="true">
            <li class="flex items-center gap-1 rounded-full bg-danger px-space-sm py-1 text-label-md font-semibold text-white shadow-elev-3"><span class="sirena size-2 rounded-full bg-[var(--p-white)]"></span>Vidrio roto · 2:14 p. m.</li>
            <li class="flex items-center gap-1 rounded-full bg-danger px-space-sm py-1 text-label-md font-semibold text-white shadow-elev-3"><span class="sirena size-2 rounded-full bg-[var(--p-white)]"></span>Puerta forzada en la entrada</li>
            <li class="flex items-center gap-1 rounded-full bg-danger px-space-sm py-1 text-label-md font-semibold text-white shadow-elev-3"><span class="sirena size-2 rounded-full bg-[var(--p-white)]"></span>La camioneta salió sin ti</li>
          </ul>
        </div>

        <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[var(--p-slate-950)] to-transparent pt-32 pb-space-xl">
          <div class="page-container pointer-events-auto flex flex-col gap-space-md">
            <div class="grid [grid-template-areas:'t']">
              <p class="titular-a max-w-[20ch] text-[2.25rem] leading-[1.06] font-bold tracking-tight [grid-area:t] md:text-[3.5rem]" aria-hidden="true">
                <span class="nota mb-space-xs block text-body-md font-semibold tracking-normal">Bogotá, martes 2:14 p. m.</span>
                Le rompieron el vidrio a plena luz del día. Y nadie vio nada.
              </p>
              <h1 class="titular-b max-w-[20ch] text-[2.25rem] leading-[1.06] font-bold tracking-tight [grid-area:t] md:text-[3.5rem]">
                Casa vigilada, camioneta ubicada, empresa controlada.
              </h1>
            </div>
            <p class="max-w-2xl text-body-lg text-white/90">
              Para quien cuida su casa y para quien cuida las de otros: GPS, cámaras, cerraduras y sensores listos para conectar, con su manual. Lo que se vigila no se pierde.
            </p>
            <div class="flex flex-wrap gap-space-sm">
              <a uiButton size="lg" href="#crea-tu-escudo"><ui-icon name="shield" />Crea tu escudo de seguridad</a>
              <a uiButton size="lg" variant="outline" routerLink="/tienda" class="border-white/70 bg-transparent text-white hover:bg-white/10">Ver la tienda</a>
            </div>
            <ul class="flex flex-wrap gap-x-space-md gap-y-space-xs text-body-md" aria-label="¿Quién eres?">
              <li><a [routerLink]="[]" [queryParams]="{ activo: 'casa' }" fragment="crea-tu-escudo" class="inline-flex items-center gap-1 underline-offset-4 hover:underline"><ui-icon name="home" [size]="18" />Quiero proteger mi casa</a></li>
              <li><a routerLink="/tienda" class="inline-flex items-center gap-1 underline-offset-4 hover:underline"><ui-icon name="construction" [size]="18" />Soy instalador</a></li>
              <li><a routerLink="/contacto" class="inline-flex items-center gap-1 underline-offset-4 hover:underline"><ui-icon name="security" [size]="18" />Tengo una empresa de seguridad</a></li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- 2 · Una sola sección: 3 pasos mientras pasan los segmentos -->
    <section class="pasos-seg overflow-hidden border-b border-line bg-[var(--sys-bg-canvas)] py-space-xl lg:py-0" aria-labelledby="titulo-pasos">
      <div class="lg:flex lg:h-[calc(100svh-4rem)] lg:items-center">
        <div class="page-container w-full lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-center lg:gap-space-xl">
          <div>
            <h2 id="titulo-pasos" class="text-headline-xl-mobile text-fg md:text-headline-xl">Crea tu escudo en 3 pasos</h2>
            <ol class="mt-space-lg flex flex-col gap-space-md">
              @for (p of pasos; track p.titulo; let i = $index) {
                <li class="paso flex gap-space-sm transition-opacity duration-300" [class.activo]="pasoActivo() === i">
                  <span class="num tnum grid size-11 shrink-0 place-items-center rounded-full text-title-md font-bold">{{ i + 1 }}</span>
                  <span>
                    <span class="flex items-center gap-space-xs text-title-lg text-fg"><ui-icon [name]="p.icono" [size]="22" class="text-highlight" />{{ p.titulo }}</span>
                    <span class="mt-1 block text-body-md text-fg-muted">{{ p.texto }}</span>
                  </span>
                </li>
              }
            </ol>
          </div>
          <!-- La franja se recorta en su columna: al avanzar no tapa los pasos -->
          <div class="min-w-0 lg:overflow-hidden">
          <ul class="pista mt-space-lg flex snap-x gap-space-md overflow-x-auto pb-space-sm lg:mt-0" aria-label="¿Qué quieres proteger?">
            @for (s of segmentos; track s.titulo) {
              <li class="w-[16rem] shrink-0 snap-start md:w-[19rem]">
                <a [routerLink]="[]" [queryParams]="{ activo: s.activo }" fragment="crea-tu-escudo" class="group block overflow-hidden rounded-[18px] bg-surface shadow-elev-2 transition-shadow hover:shadow-elev-3">
                  <span class="relative block aspect-[4/5] overflow-hidden">
                    <img [src]="cld(s.imagen, 960)" [alt]="s.titulo" loading="lazy" class="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span class="velo-tarjeta absolute inset-0" aria-hidden="true"></span>
                    <span class="absolute inset-x-0 bottom-0 p-space-md text-white">
                      <span class="block text-title-lg leading-tight font-bold">{{ s.titulo }}</span>
                      <span class="mt-1 block text-body-sm text-white/90">{{ s.para }}</span>
                      <span class="mt-space-sm inline-flex items-center gap-1 text-label-md font-semibold">Crear su escudo<ui-icon name="arrow_forward" [size]="18" class="transition-transform group-hover:translate-x-1" /></span>
                    </span>
                  </span>
                </a>
              </li>
            }
          </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- 3 · La herramienta completa -->
    <section id="crea-tu-escudo" class="scroll-mt-16 border-b border-line bg-surface">
      <div class="page-container py-space-lg">
        <div class="mb-space-sm flex flex-wrap items-end justify-between gap-space-sm">
          <h2 class="text-headline-lg text-fg">Crea tu escudo de seguridad</h2>
          <p class="text-body-md text-fg-muted">Toca cada equipo: ves dónde va, qué necesita para funcionar y cuánto suma.</p>
        </div>
        <app-personaliza [embebido]="true" [activo]="activo()" />
      </div>
    </section>

    <!-- 4 · Lo más pedido -->
    <section class="page-container py-space-2xl">
      <div class="flex flex-wrap items-end justify-between gap-space-md">
        <div>
          <h2 class="text-headline-xl-mobile text-fg md:text-headline-xl">Lo más pedido</h2>
          <p class="mt-space-xs text-body-lg text-fg-muted">Rastreo desde {{ desde() | cop }}. Precios con IVA y envío incluido.</p>
        </div>
        <a uiButton variant="outline" routerLink="/tienda">Ver toda la tienda<ui-icon name="arrow_forward" [size]="18" /></a>
      </div>
      <ul class="mt-space-lg grid gap-space-md sm:grid-cols-2 lg:grid-cols-4">
        @for (p of destacados(); track p.slug) {
          <li><ui-product-card [product]="tarjeta(p)" (add)="agregar(p)" (info)="router.navigate(['/producto', p.slug])" /></li>
        }
      </ul>
    </section>

    <!-- 5 · Manuales -->
    <section class="page-container pb-space-2xl">
      <div class="flex flex-col items-start justify-between gap-space-lg rounded-[16px] bg-action p-space-xl text-white md:flex-row md:items-center">
        <div>
          <h2 class="text-headline-xl-mobile md:text-headline-xl">Tu compra incluye los manuales de uso</h2>
          <p class="mt-space-xs max-w-2xl text-body-lg">Cada equipo llega listo para conectar, con su guía paso a paso.</p>
        </div>
        <a routerLink="/manuales" class="inline-flex h-12 shrink-0 items-center gap-space-sm rounded-md bg-surface px-space-lg text-title-md font-semibold text-brand-text transition-opacity hover:opacity-90">
          <ui-icon name="menu_book" />Buscar un manual
        </a>
      </div>
    </section>
  `,
  styles: `
    .velo-panel { background: linear-gradient(180deg, color-mix(in srgb, var(--p-slate-950) 45%, transparent), transparent 35%, transparent 60%, color-mix(in srgb, var(--p-slate-950) 55%, transparent)); }
    .velo-tarjeta { background: linear-gradient(180deg, transparent 40%, color-mix(in srgb, var(--p-slate-950) 85%, transparent)); }
    .titular-a, .alerta, .mundo-a { opacity: 0; }
    /* Foto del robo clara y nítida; el texto se apoya solo en el degradado de abajo */
    .foto-robo { filter: brightness(1.08) contrast(1.06) saturate(1.05); }
    .titular-a { text-shadow: 0 2px 18px color-mix(in srgb, var(--p-slate-950) 70%, transparent); }
    .nota { color: color-mix(in srgb, var(--p-white) 85%, transparent); }
    .sirena { animation: sirena 1s steps(2, jump-none) infinite; }
    @keyframes sirena { 50% { opacity: .2; } }
    .paso { opacity: .55; }
    .paso.activo { opacity: 1; }
    .paso .num { background: var(--sys-bg-surface-2); color: var(--sys-text-primary); }
    .paso.activo .num { background-image: var(--gradient-action); color: var(--p-white); }
    @media (max-width: 1023px) { .paso { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .sirena { animation: none; } .paso { opacity: 1; } }
  `,
})
export class Inicio {
  /** ?activo=moto desde los segmentos: la herramienta llega con ese segmento elegido. */
  readonly activo = input<string>();

  protected readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });
  protected readonly cld = cld;
  protected readonly inseguro = FOTOS.u_inseguro.src;
  protected readonly triptico = TRIPTICO;
  protected readonly segmentos = SEGMENTOS;
  protected readonly pasos = PASOS;
  /** Paso resaltado mientras pasan los segmentos (escritorio). */
  protected readonly pasoActivo = signal(0);

  constructor() {
    momento(({ gsap, raiz }) => {
      const q = (s: string) => raiz.querySelector(s);
      const qa = (s: string) => raiz.querySelectorAll(s);
      gsap.set([q('.mundo-a'), q('.titular-a'), q('.alerta')], { opacity: 1 });
      gsap.set(q('.titular-b'), { opacity: 0, y: 24 });
      gsap.set(qa('.estados li'), { opacity: 0, x: -16 });
      const cambio = (tl: ReturnType<typeof gsap.timeline>) =>
        tl
          .to(q('.alerta'), { opacity: 0, duration: 0.3 }, 0.05)
          .to(q('.mundo-a'), { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'power3.inOut' }, 0.1)
          .to(q('.titular-a'), { opacity: 0, y: -24, duration: 0.35 }, 0.35)
          .to(q('.titular-b'), { opacity: 1, y: 0, duration: 0.45 }, 0.7)
          .to(qa('.estados li'), { opacity: 1, x: 0, duration: 0.35, stagger: 0.08, ease: 'back.out(1.6)' }, 0.9);
      const mm = gsap.matchMedia();
      mm.add(ESCRITORIO, () => {
        cambio(gsap.timeline({ scrollTrigger: { trigger: q('.banner'), start: 'top 64px', end: '+=120%', pin: true, scrub: 0.6 } }));
        const seccion = q('.pasos-seg') as HTMLElement | null;
        const pista = q('.pista') as HTMLElement | null;
        if (seccion && pista) {
          pista.style.overflow = 'visible';
          const distancia = () => Math.max(0, pista.scrollWidth - pista.clientWidth + 48);
          gsap.to(pista, {
            x: () => -distancia(),
            ease: 'none',
            scrollTrigger: {
              trigger: seccion,
              start: 'top 64px',
              end: () => '+=' + distancia(),
              pin: true,
              scrub: 0.5,
              invalidateOnRefresh: true,
              onUpdate: (st) => this.pasoActivo.set(Math.min(2, Math.floor(st.progress * 3))),
            },
          });
          return () => (pista.style.overflow = '');
        }
        return undefined;
      });
      mm.add('(max-width: 1023px)', () => {
        cambio(gsap.timeline({ delay: 1.4, defaults: { duration: 1.2 } }));
      });
    });
  }

  /** ponytail: selección fija; pasar a "más vendidos" reales cuando haya pedidos suficientes. */
  private readonly slugsDestacados = ['strt3', 'strt6', 'strt8', 'strt66'];
  protected readonly destacados = computed(() =>
    this.slugsDestacados.map((s) => this.productos().find((p) => p.slug === s)).filter((p): p is Producto => !!p),
  );
  protected readonly desde = computed(() => Math.min(...this.productos().filter((p) => p.categoria === 'GPS').map((p) => p.precio)));
  protected readonly tarjeta = aTarjeta;

  protected agregar(p: Producto): void {
    this.cart.add({ slug: p.slug, nombre: p.nombre, precio: p.precio, imagen: p.imagen });
    this.router.navigate(['/carrito']);
  }
}
