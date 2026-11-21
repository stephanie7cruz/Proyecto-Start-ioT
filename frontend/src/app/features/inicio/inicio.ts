import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CATALOGO_LOCAL, Producto, TiendaService } from '../../core/services/tienda.service';
import { aTarjeta } from '../tienda/tienda';
import { CopPipe, UiButton, UiIcon, UiProductCard } from '../../shared/ui';
import { ACTIVOS, Equipo, accesoriosDe, rastreadoresDe } from '../personaliza/configurador.data';
import { SioKitFoto, TarjetaKit } from '../personaliza/kit-foto';
import { ESCRITORIO, momento, porPalabras } from '../../core/motion/gsap';

@Component({
  selector: 'app-inicio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CopPipe, SioKitFoto, UiButton, UiIcon, UiProductCard],
  template: `
    <!-- Hero -->
    <section class="overflow-x-clip border-b border-line bg-surface">
      <div class="page-container flex flex-col gap-space-xl py-space-2xl lg:py-space-3xl">
        <div class="flex flex-col items-center gap-space-lg text-center">
          <h1 class="text-headline-xl-mobile text-fg sm:text-display lg:text-[3.25rem] lg:leading-[1.1]">
            Somos la revolución del IoT.
          </h1>
          <p class="max-w-2xl text-body-lg text-fg-muted">
            Rastreo GPS, cámaras, control de acceso y alarmas. Dinos qué quieres proteger y te armamos el kit, con precio al instante.
          </p>
          <div class="flex flex-wrap justify-center gap-space-sm">
            <a uiButton size="lg" routerLink="/personaliza"><ui-icon name="tune" />Arma tu kit</a>
            <a uiButton size="lg" variant="outline" routerLink="/tienda">Ver la tienda</a>
          </div>
          <ul class="flex flex-wrap justify-center gap-x-space-lg gap-y-space-xs text-body-sm text-fg-muted">
            <li class="inline-flex items-center gap-1"><ui-icon name="engineering" [size]="18" class="text-highlight" />Te conectamos con un técnico</li>
            <li class="inline-flex items-center gap-1"><ui-icon name="local_shipping" [size]="18" class="text-highlight" />Envíos a toda Colombia</li>
            <li class="inline-flex items-center gap-1"><ui-icon name="support_agent" [size]="18" class="text-highlight" />Soporte técnico</li>
          </ul>
        </div>
        <a
          routerLink="/personaliza"
          [queryParams]="{ activo: 'carro', equipo: tarjetasHero()[0]?.equipo?.slug }"
          class="group relative mx-auto block w-full max-w-6xl"
          aria-label="Arma tu kit para carro"
        >
          <sio-kit-foto [imagen]="carro.imagen" alt="Carro con su kit de rastreo" [tarjetas]="tarjetasHero()" [interactivo]="false" [prioridad]="true" />
          <span class="mt-space-md flex items-center justify-center gap-1 text-title-md text-brand-text">
            Arma el kit de tu carro<ui-icon name="arrow_forward" [size]="18" class="transition-transform group-hover:translate-x-1" />
          </span>
        </a>
      </div>
    </section>

    <!-- ¿Qué quieres proteger? -->
    <section class="page-container py-space-2xl">
      <h2 class="text-headline-xl-mobile text-fg md:text-headline-xl">¿Qué quieres proteger?</h2>
      <p class="mt-space-xs text-body-lg text-fg-muted">Elige y arma tu kit en dos minutos.</p>
      <ul class="mt-space-lg grid grid-cols-2 gap-space-md sm:grid-cols-3 lg:grid-cols-4">
        @for (a of activos; track a.id) {
          <li>
            <a
              routerLink="/personaliza"
              [queryParams]="{ activo: a.id }"
              class="group flex h-full flex-col gap-space-sm rounded-lg border border-line bg-surface p-space-md transition-colors hover:border-brand hover:bg-brand-soft"
            >
              <span class="grid size-12 place-items-center rounded-md bg-surface-2 text-brand-text transition-colors group-hover:bg-brand group-hover:text-on-brand">
                <ui-icon [name]="a.icono" [size]="26" />
              </span>
              <span class="text-title-lg text-fg">{{ a.nombre }}</span>
              <span class="text-body-sm text-fg-muted">{{ a.frase }}</span>
            </a>
          </li>
        }
        <li>
          <a
            routerLink="/contacto"
            class="flex h-full flex-col justify-center gap-space-sm rounded-lg border border-dashed border-line-strong p-space-md text-fg-muted transition-colors hover:border-brand hover:text-fg"
          >
            <ui-icon name="support_agent" [size]="26" />
            <span class="text-title-lg">¿Otra necesidad?</span>
            <span class="text-body-sm">Cuéntanos y te armamos la solución.</span>
          </a>
        </li>
      </ul>
    </section>

    <!-- Lo más pedido -->
    <section class="border-t border-line bg-surface">
      <div class="page-container py-space-2xl">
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
      </div>
    </section>

    <!-- Así funciona -->
    <section class="border-y border-line bg-surface-2">
      <div class="page-container py-space-2xl">
        <h2 class="text-headline-xl-mobile text-fg md:text-headline-xl">Así funciona</h2>
        <ol class="mt-space-lg grid gap-space-md md:grid-cols-3">
          @for (p of pasos; track p.titulo; let i = $index) {
            <li class="flex flex-col gap-space-sm rounded-lg border border-line bg-surface p-space-lg">
              <span class="tnum grid size-10 place-items-center rounded-full bg-brand text-title-md font-bold text-on-brand">{{ i + 1 }}</span>
              <h3 class="text-title-lg text-fg">{{ p.titulo }}</h3>
              <p class="text-body-md text-fg-muted">{{ p.texto }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <!-- Cierre -->
    <section class="page-container py-space-2xl">
      <div class="flex flex-col items-start justify-between gap-space-lg rounded-lg bg-action p-space-xl md:flex-row md:items-center">
        <div>
          <h2 class="text-headline-xl-mobile md:text-headline-xl">Tu kit empieza con un toque.</h2>
          <p class="mt-space-xs text-body-lg">Elige qué proteger y mira cómo queda.</p>
        </div>
        <a routerLink="/personaliza" class="inline-flex h-12 items-center gap-space-sm rounded-md bg-surface px-space-lg text-title-md font-semibold text-brand-text transition-opacity hover:opacity-90">
          <ui-icon name="tune" />Arma tu kit
        </a>
      </div>
    </section>
  `,
})
export class Inicio {
  protected readonly activos = ACTIVOS;
  protected readonly carro = ACTIVOS[0];
  protected readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });
  constructor() {
    // Momento de Start IoT (docs/IDENTIDAD_LINEAS.md): «el kit se arma solo». El titular entra por palabras y
    // cada pieza llega desde fuera de la foto y encaja sobre el carro; la del GPS, que va elegida, cierra.
    momento((h) => {
      const { gsap, raiz } = h;
      const tl = gsap.timeline({ defaults: { ease: 'back.out(1.6)' } });
      const titular = porPalabras(h, 'h1');
      if (titular) tl.add(titular, 0);
      const mm = gsap.matchMedia();
      mm.add(ESCRITORIO, () => {
        const piezas = Array.from(raiz.querySelectorAll<HTMLElement>('sio-kit-foto ul > li'));
        const foto = raiz.querySelector<HTMLElement>('sio-kit-foto img');
        if (foto) tl.from(foto, { scale: 1.08, opacity: 0, duration: 1.1, ease: 'expo.out' }, 0.15);
        // Las de la izquierda entran por la izquierda y las de la derecha por la derecha, girando un poco.
        tl.from(
          piezas,
          {
            x: (_: number, el: HTMLElement) => (parseFloat(el.style.left) < 50 ? -320 : 320),
            y: -60,
            rotation: (i: number) => (i % 2 ? 14 : -12),
            scale: 0.55,
            opacity: 0,
            duration: 0.95,
            stagger: 0.16,
          },
          0.45,
        );
        const elegida = raiz.querySelector('sio-kit-foto .elegida');
        if (elegida) tl.fromTo(elegida, { scale: 1 }, { scale: 1.12, duration: 0.25, yoyo: true, repeat: 1, ease: 'power2.out' });
      });
      mm.add('(max-width: 1023px)', () => {
        // En el celular las piezas son puntos numerados sobre la foto: aparecen uno tras otro.
        tl.from(raiz.querySelectorAll('sio-kit-foto button.size-11'), { scale: 0, opacity: 0, duration: 0.6, stagger: 0.12 }, 0.4);
      });
    });
  }

  /** El kit del carro como en el configurador: el GPS (elegido) y sus accesorios sobre la foto. */
  protected readonly tarjetasHero = computed<TarjetaKit[]>(() => {
    // Misma selección y orden que Personaliza (cupo = posiciones de la foto menos la del GPS).
    const cupo = this.carro.coords.length - 1;
    const gps = rastreadoresDe('carro', this.productos(), cupo)[0];
    return [gps, ...accesoriosDe('carro', gps, this.productos()).slice(0, cupo)]
      .filter((e): e is Equipo => !!e)
      .map((e, i) => ({ equipo: e, coord: this.carro.coords[i], seleccionado: i === 0, gps: i === 0 }));
  });
  /** ponytail: selección fija; pasar a "más vendidos" reales cuando haya pedidos suficientes. */
  private readonly slugsDestacados = ['strt3', 'strt6', 'strt8', 'strt66'];
  protected readonly destacados = computed(() =>
    this.slugsDestacados.map((s) => this.productos().find((p) => p.slug === s)).filter((p): p is Producto => !!p),
  );
  protected readonly desde = computed(() =>
    Math.min(...this.productos().filter((p) => p.categoria === 'GPS').map((p) => p.precio)),
  );
  protected readonly tarjeta = aTarjeta;

  protected agregar(p: Producto): void {
    this.cart.add({ slug: p.slug, nombre: p.nombre, precio: p.precio, imagen: p.imagen });
    this.router.navigate(['/carrito']);
  }

  protected readonly pasos = [
    { titulo: 'Elige qué proteger', texto: 'Tu vehículo, tu flota, tu casa o tu negocio.' },
    { titulo: 'Dinos qué quieres lograr', texto: 'Verlo en el mapa, abrir sin llaves, ver tu entrada… Te recomendamos los equipos.' },
    { titulo: 'Recíbelo e instálalo', texto: 'Envío a toda Colombia. Lo instalas tú o te conectamos con un técnico.' },
  ];
}
