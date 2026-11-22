import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CATALOGO_LOCAL, Producto, TiendaService } from '../../core/services/tienda.service';
import { aTarjeta } from '../tienda/tienda';
import { CopPipe, UiButton, UiIcon, UiProductCard } from '../../shared/ui';
import { ACTIVOS, ActivoId, cld } from '../personaliza/configurador.data';
import { FOTOS, Foto, credito } from '../personaliza/fotos';
import { Personaliza } from '../personaliza/personaliza';
import { ESCRITORIO, momento } from '../../core/motion/gsap';

interface Segmento {
  activo: ActivoId;
  titulo: string;
  imagen: string;
  credito: string;
}

const deFoto = (activo: ActivoId, titulo: string, f: Foto): Segmento => ({ activo, titulo, imagen: f.src, credito: credito(f) });

/** Los modelos más populares en Colombia primero; luego los espacios y lo personal con la foto del configurador. */
const SEGMENTOS: Segmento[] = [
  deFoto('carro', 'Mazda CX-30', FOTOS.carro),
  deFoto('carro', 'Chevrolet Onix', FOTOS.onix),
  deFoto('carro', 'Renault Duster', FOTOS.duster),
  deFoto('carro', 'Kia Picanto', FOTOS.picanto),
  deFoto('carro', 'Toyota Corolla Cross', FOTOS.corolla),
  deFoto('moto', 'Bajaj Pulsar NS', FOTOS.pulsar),
  deFoto('moto', 'Yamaha NMAX', FOTOS.nmax),
  deFoto('camion', 'Chevrolet NHR', FOTOS.nhr),
  deFoto('carga', 'Tractocamión', FOTOS.carga),
  deFoto('flotas', 'Tu flota', FOTOS.flotas),
  ...ACTIVOS.filter((a) => a.grupo !== 'vehiculo').map((a) => ({ activo: a.id, titulo: a.nombre, imagen: a.imagen, credito: a.credito })),
];

/**
 * Inicio de Start IoT (plan del 22 nov 2026): la herramienta «Personaliza tu kit» es la prioridad.
 * 1 · Banner: de un entorno descuidado a uno bajo control desde el celular (GSAP, atado al scroll en escritorio).
 * 2 · Cómo funciona. 3 · Qué puedes proteger (franja horizontal). 4 · La herramienta completa. 5 · Lo más pedido.
 * Sin GSAP o con reduced-motion se ve el estado final (bajo control) y todo es legible.
 */
@Component({
  selector: 'app-inicio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CopPipe, Personaliza, UiButton, UiIcon, UiProductCard],
  template: `
    <!-- 1 · De inseguro a bajo control -->
    <section class="banner relative isolate overflow-hidden bg-[var(--sys-bg-canvas)]">
      <div class="relative h-[min(92svh,820px)] min-h-[560px]">
        <img [src]="cld(inseguro.src, 1280)" alt="Calle con locales cerrados y grafitis" class="absolute inset-0 size-full object-cover grayscale-[.6]" fetchpriority="high" />
        <div class="absolute inset-0 bg-[var(--sys-scrim)]" aria-hidden="true"></div>
        <!-- Alertas del entorno inseguro -->
        <ul class="alerta pointer-events-none absolute top-[18%] right-[6%] flex flex-col items-end gap-space-xs max-sm:hidden" aria-hidden="true">
          <li class="flex items-center gap-1 rounded-full bg-danger px-space-sm py-1 text-label-md font-semibold text-white shadow-elev-2"><span class="sirena size-2 rounded-full bg-white"></span>Movimiento en la entrada</li>
          <li class="flex items-center gap-1 rounded-full bg-danger px-space-sm py-1 text-label-md font-semibold text-white shadow-elev-2"><span class="sirena size-2 rounded-full bg-white"></span>Carro fuera de su lugar</li>
        </ul>

        <!-- Entorno bajo control (se revela) -->
        <div class="seguro absolute inset-0">
          <img [src]="cld(seguro.src, 1280)" alt="Fachadas coloridas y cuidadas de Guatapé" class="absolute inset-0 size-full object-cover" />
          <div class="velo-seguro absolute inset-0" aria-hidden="true"></div>
          <!-- Lo que ves en el celular -->
          <div class="panel placa-clara absolute right-[5%] bottom-[10%] w-[19rem] rounded-[20px] bg-surface p-space-md text-fg shadow-elev-3 max-md:hidden" aria-hidden="true">
            <p class="text-label-md font-semibold text-fg-muted">Tu celular · ahora</p>
            <ul class="mt-space-sm flex flex-col gap-space-xs text-body-sm">
              <li class="flex items-center gap-space-xs"><ui-icon name="lock" [size]="18" class="text-success" />Puerta principal cerrada</li>
              <li class="flex items-center gap-space-xs"><ui-icon name="videocam" [size]="18" class="text-success" />Cámara de la entrada en vivo</li>
              <li class="flex items-center gap-space-xs"><ui-icon name="location_on" [size]="18" class="text-success" />Tu carro, donde lo dejaste</li>
              <li class="flex items-center gap-space-xs"><ui-icon name="pets" [size]="18" class="text-success" />Tu perro, en el parque</li>
            </ul>
          </div>
        </div>

        <div class="page-container relative flex h-full flex-col justify-center gap-space-lg text-white">
          <div class="grid [grid-template-areas:'t']">
            <p class="titular-a max-w-[15ch] text-[2.6rem] leading-[1.05] font-bold tracking-tight [grid-area:t] md:text-[4rem]" aria-hidden="true">
              Lo que no ves, te preocupa.
            </p>
            <h1 class="titular-b max-w-[15ch] text-[2.6rem] leading-[1.05] font-bold tracking-tight [grid-area:t] md:text-[4rem]">
              Todo bajo control, desde tu celular.
            </h1>
          </div>
          <p class="max-w-xl text-body-lg text-white/90">
            Rastreo GPS, cámaras, teleporteros y control de acceso para tu carro, tu moto, tu casa y tu finca. Arma tu kit y míralo en la foto antes de comprar.
          </p>
          <div class="flex flex-wrap gap-space-sm">
            <a uiButton size="lg" href="#arma-tu-kit"><ui-icon name="tune" />Arma tu kit</a>
            <a uiButton size="lg" variant="outline" routerLink="/tienda" class="border-white/70 bg-transparent text-white hover:bg-white/10">Ver la tienda</a>
          </div>
        </div>
        <p class="absolute right-2 bottom-1.5 text-[10px] text-white/70">{{ creditoBanner }}</p>
      </div>
    </section>

    <!-- 2 · Cómo funciona -->
    <section class="border-b border-line bg-surface">
      <div class="page-container py-space-2xl">
        <h2 class="text-headline-xl-mobile text-fg md:text-headline-xl">Arma tu kit en tres pasos</h2>
        <ol class="mt-space-lg grid gap-space-lg md:grid-cols-3">
          @for (p of pasos; track p.titulo; let i = $index) {
            <li class="flex gap-space-md">
              <span class="tnum grid size-12 shrink-0 place-items-center rounded-full bg-action text-title-lg font-bold text-white">{{ i + 1 }}</span>
              <span>
                <span class="flex items-center gap-space-xs text-title-lg text-fg"><ui-icon [name]="p.icono" [size]="22" class="text-highlight" />{{ p.titulo }}</span>
                <span class="mt-space-xs block text-body-md text-fg-muted">{{ p.texto }}</span>
              </span>
            </li>
          }
        </ol>
      </div>
    </section>

    <!-- 3 · Qué puedes proteger -->
    <section class="segmentos overflow-hidden bg-[var(--sys-bg-canvas)] py-space-2xl" aria-labelledby="titulo-segmentos">
      <div class="page-container">
        <h2 id="titulo-segmentos" class="text-headline-xl-mobile text-fg md:text-headline-xl">¿Qué quieres proteger?</h2>
        <p class="mt-space-xs max-w-2xl text-body-lg text-fg-muted">Los carros y motos que más se mueven en Colombia, tu casa, tu apartamento, tu finca y los tuyos. Toca uno y armas su kit.</p>
      </div>
      <ul class="pista mt-space-lg flex snap-x gap-space-md overflow-x-auto px-[max(1rem,calc((100vw-80rem)/2+1.5rem))] pb-space-sm">
        @for (s of segmentos; track s.titulo) {
          <li class="w-[17rem] shrink-0 snap-start md:w-[20rem]">
            <a [routerLink]="[]" [queryParams]="{ activo: s.activo }" fragment="arma-tu-kit" class="group block overflow-hidden rounded-[16px] bg-surface shadow-elev-1 transition-shadow hover:shadow-elev-3">
              <span class="relative block aspect-[4/3] overflow-hidden">
                <img [src]="cld(s.imagen, 640)" [alt]="s.titulo" loading="lazy" class="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <span class="absolute right-1.5 bottom-1 rounded bg-black/45 px-1 text-[10px] text-white/90">{{ s.credito }}</span>
              </span>
              <span class="flex items-center justify-between gap-space-sm p-space-md">
                <span>
                  <span class="block text-label-md text-fg-muted">{{ nombreActivo(s.activo) }}</span>
                  <span class="block text-title-lg text-fg">{{ s.titulo }}</span>
                </span>
                <ui-icon name="arrow_forward" class="text-brand-text transition-transform group-hover:translate-x-1" />
              </span>
            </a>
          </li>
        }
      </ul>
    </section>

    <!-- 4 · La herramienta completa -->
    <section id="arma-tu-kit" class="scroll-mt-16 border-y border-line bg-surface">
      <div class="page-container py-space-lg">
        <div class="mb-space-sm flex flex-wrap items-end justify-between gap-space-sm">
          <h2 class="text-headline-lg text-fg">Arma tu kit</h2>
          <p class="text-body-md text-fg-muted">Elige qué proteger, toca los equipos en la foto y guarda tu kit.</p>
        </div>
        <app-personaliza [embebido]="true" [activo]="activo()" />
      </div>
    </section>

    <!-- 5 · Lo más pedido -->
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

    <!-- 6 · Manuales -->
    <section class="page-container pb-space-2xl">
      <div class="flex flex-col items-start justify-between gap-space-lg rounded-[16px] bg-action p-space-xl text-white md:flex-row md:items-center">
        <div>
          <h2 class="text-headline-xl-mobile md:text-headline-xl">Tu compra incluye los manuales de uso</h2>
          <p class="mt-space-xs max-w-2xl text-body-lg">Cada equipo llega listo para conectar, con su guía paso a paso. Míralas antes de comprar.</p>
        </div>
        <a routerLink="/manuales" class="inline-flex h-12 shrink-0 items-center gap-space-sm rounded-md bg-surface px-space-lg text-title-md font-semibold text-brand-text transition-opacity hover:opacity-90">
          <ui-icon name="menu_book" />Ver manuales
        </a>
      </div>
    </section>
  `,
  styles: `
    .velo-seguro { background: linear-gradient(90deg, color-mix(in srgb, var(--p-slate-950) 82%, transparent), color-mix(in srgb, var(--p-slate-950) 45%, transparent) 50%, color-mix(in srgb, var(--p-slate-950) 5%, transparent) 80%); }
    .titular-a { opacity: 0; }
    .alerta { opacity: 0; }
    .sirena { animation: sirena 1s steps(2, jump-none) infinite; }
    @keyframes sirena { 50% { opacity: .2; } }
    @media (prefers-reduced-motion: reduce) { .sirena { animation: none; } }
  `,
})
export class Inicio {
  /** ?activo=moto desde la franja de segmentos: la herramienta llega con ese segmento elegido. */
  readonly activo = input<string>();

  protected readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });
  protected readonly cld = cld;
  protected readonly inseguro = FOTOS.inseguro;
  protected readonly seguro = FOTOS.seguro;
  protected readonly creditoBanner = credito(FOTOS.inseguro) + ' · ' + credito(FOTOS.seguro).replace('Foto: ', '');
  protected readonly segmentos = SEGMENTOS;

  constructor() {
    // Momento de Start IoT: el entorno descuidado y con alarmas se vuelve uno cuidado y bajo control.
    momento(({ gsap, raiz }) => {
      const banner = raiz.querySelector('.banner');
      gsap.set(raiz.querySelector('.titular-a'), { opacity: 1 });
      gsap.set(raiz.querySelector('.alerta'), { opacity: 1 });
      gsap.set(raiz.querySelector('.titular-b'), { opacity: 0, y: 24 });
      gsap.set(raiz.querySelector('.panel'), { opacity: 0, y: 30 });
      gsap.set(raiz.querySelector('.seguro'), { clipPath: 'inset(0 0 0 100%)' });
      const pasos = (tl: ReturnType<typeof gsap.timeline>) =>
        tl
          .to(raiz.querySelector('.alerta'), { opacity: 0, duration: 0.3 }, 0.1)
          .to(raiz.querySelector('.seguro'), { clipPath: 'inset(0 0 0 0%)', duration: 1, ease: 'power2.inOut' }, 0)
          .to(raiz.querySelector('.titular-a'), { opacity: 0, y: -24, duration: 0.35 }, 0.25)
          .to(raiz.querySelector('.titular-b'), { opacity: 1, y: 0, duration: 0.45 }, 0.5)
          .to(raiz.querySelector('.panel'), { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' }, 0.75);
      const mm = gsap.matchMedia();
      // Escritorio: la escena se fija y el scroll la recorre.
      mm.add(ESCRITORIO, () => {
        pasos(gsap.timeline({ scrollTrigger: { trigger: banner, start: 'top 64px', end: '+=110%', pin: true, scrub: 0.6 } }));
        // La franja de segmentos avanza en horizontal mientras bajas.
        const seccion = raiz.querySelector<HTMLElement>('.segmentos');
        const pista = raiz.querySelector<HTMLElement>('.pista');
        if (seccion && pista) {
          pista.style.overflow = 'visible';
          const distancia = () => Math.max(0, pista.scrollWidth - window.innerWidth);
          gsap.to(pista, {
            x: () => -distancia(),
            ease: 'none',
            scrollTrigger: { trigger: seccion, start: 'top 64px', end: () => '+=' + distancia(), pin: true, scrub: 0.5, invalidateOnRefresh: true },
          });
          return () => (pista.style.overflow = '');
        }
        return undefined;
      });
      // Celular: no se fija nada; el cambio ocurre solo, un momento después de cargar.
      mm.add('(max-width: 1023px)', () => {
        pasos(gsap.timeline({ delay: 1.2, defaults: { duration: 1.4 } }));
      });
    });
  }

  protected nombreActivo(id: ActivoId): string {
    return ACTIVOS.find((a) => a.id === id)?.nombre ?? '';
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

  protected readonly pasos = [
    { icono: 'touch_app', titulo: 'Elige qué proteger', texto: 'Tu carro, tu moto, tu casa, tu finca o los tuyos. La foto cambia a ese segmento.' },
    { icono: 'hub', titulo: 'Toca los equipos', texto: 'Cada equipo aparece en la foto, unido al lugar donde va, con su ficha y su precio al lado.' },
    { icono: 'shopping_bag', titulo: 'Guarda y compra', texto: 'Guarda tus kits, revisa el resumen y paga. Te llegan con sus manuales de uso.' },
  ];
}
