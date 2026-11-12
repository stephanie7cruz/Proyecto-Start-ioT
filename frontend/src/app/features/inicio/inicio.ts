import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CATALOGO_LOCAL, Producto, TiendaService } from '../../core/services/tienda.service';
import { aTarjeta } from '../tienda/tienda';
import { CopPipe, PuntoEscena, SioEscena, UiButton, UiIcon, UiProductCard } from '../../shared/ui';
import { ACTIVOS, ESCENAS } from '../personaliza/configurador.data';

@Component({
  selector: 'app-inicio',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CopPipe, SioEscena, UiButton, UiIcon, UiProductCard],
  template: `
    <!-- Hero -->
    <section class="border-b border-line bg-surface">
      <div class="page-container grid items-center gap-space-xl py-space-2xl lg:grid-cols-12 lg:py-24">
        <div class="flex flex-col gap-space-lg lg:col-span-6">
          <p class="eyebrow text-brand-text">Start IoT</p>
          <h1 class="text-headline-xl-mobile text-fg sm:text-display lg:text-[3.25rem] lg:leading-[1.1]">
            Somos la revolución del IoT.
          </h1>
          <p class="max-w-xl text-body-lg text-fg-muted">
            Rastreo GPS, cámaras, control de acceso y alarmas. Dinos qué quieres proteger y te armamos el kit, con precio al instante.
          </p>
          <div class="flex flex-wrap gap-space-sm">
            <a uiButton size="lg" routerLink="/personaliza"><ui-icon name="tune" />Arma tu kit</a>
            <a uiButton size="lg" variant="outline" routerLink="/tienda">Ver la tienda</a>
          </div>
          <ul class="flex flex-wrap gap-x-space-lg gap-y-space-xs text-body-sm text-fg-muted">
            <li class="inline-flex items-center gap-1"><ui-icon name="engineering" [size]="18" class="text-highlight" />Te conectamos con un técnico</li>
            <li class="inline-flex items-center gap-1"><ui-icon name="local_shipping" [size]="18" class="text-highlight" />Envíos a toda Colombia</li>
            <li class="inline-flex items-center gap-1"><ui-icon name="support_agent" [size]="18" class="text-highlight" />Soporte técnico</li>
          </ul>
        </div>
        <a
          routerLink="/personaliza"
          [queryParams]="{ activo: 'carro' }"
          class="group relative block rounded-lg border border-line bg-surface-2 p-space-lg transition-colors hover:border-brand lg:col-span-6"
          aria-label="Arma tu kit para carro"
        >
          <sio-escena tipo="carro" alt="Carro con rastreador, botón de pánico y audio de cabina" [puntos]="puntosHero" [soloVer]="true" />
          <span class="mt-space-md inline-flex items-center gap-1 text-title-md text-brand-text">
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
              [routerLink]="a.grupo === 'personal' ? '/tienda' : '/personaliza'"
              [queryParams]="a.grupo === 'personal' ? { para: a.id } : { activo: a.id }"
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
      <div class="flex flex-col items-start justify-between gap-space-lg rounded-lg bg-brand p-space-xl text-on-brand md:flex-row md:items-center">
        <div>
          <h2 class="text-headline-xl-mobile md:text-headline-xl">Tu kit empieza con un toque.</h2>
          <p class="mt-space-xs text-body-lg opacity-85">Elige qué proteger y mira cómo queda.</p>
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
  /** Los tres primeros objetivos del carro, como muestra en el hero. */
  protected readonly puntosHero: PuntoEscena[] = ESCENAS.carro!.slice(0, 3).map((o, i) => ({
    id: o.id, x: o.x, y: o.y, n: i + 1, titulo: o.titulo, estado: 'listo',
  }));
  protected readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });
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
