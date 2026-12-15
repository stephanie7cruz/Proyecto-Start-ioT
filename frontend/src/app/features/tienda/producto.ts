import { Title } from '@angular/platform-browser';
import { isPlatformBrowser } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { CartService } from '../../core/cart/cart.service';
import { Producto, TiendaService } from '../../core/services/tienda.service';
import { CopPipe, SioDepthPhoto, UiBadge, UiBreadcrumb, UiButton, UiCard, UiEmptyState, UiIcon, UiIconButton, UiSkeleton } from '../../shared/ui';
import { ACTIVOS, cld, nombreCategoria, nombreVisible } from '../personaliza/configurador.data';

/** /producto/:slug — foto con profundidad, visor 3D/AR si hay modelo aprobado, compatibles y agregar al carrito. */
@Component({
  selector: 'app-producto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [RouterLink, CopPipe, SioDepthPhoto, UiBadge, UiBreadcrumb, UiButton, UiCard, UiEmptyState, UiIcon, UiIconButton, UiSkeleton],
  template: `
    <div class="page-container flex flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      @if (producto() === undefined) {
        <ui-skeleton class="h-96 w-full" />
      } @else if (producto() === null) {
        <ui-empty-state icon="search_off" title="Producto no encontrado" text="Puede que ya no esté disponible.">
          <a uiButton routerLink="/tienda">Ver la tienda</a>
        </ui-empty-state>
      } @else {
        @let p = producto()!;
        <ui-breadcrumb [items]="[{ label: 'Inicio', link: '/' }, { label: 'Tienda', link: '/tienda' }, { label: nombreVisible(p.nombre) }]" />
        <div class="grid items-start gap-space-xl lg:grid-cols-12">
          <div class="flex flex-col gap-space-sm lg:col-span-7">
            <div class="relative aspect-square overflow-hidden rounded-lg border border-line bg-white" [style.view-transition-name]="'p-' + p.slug">
              @if (vista() === '3d' && modelo()) {
                <model-viewer [attr.src]="modelo()" [attr.poster]="cld(p.imagen, 900)" [attr.alt]="'Modelo 3D de ' + p.nombre"
                  camera-controls auto-rotate ar ar-modes="webxr scene-viewer quick-look" shadow-intensity="1" touch-action="pan-y"
                  class="block size-full"></model-viewer>
              } @else {
                <sio-depth-photo class="size-full p-space-lg" [src]="cld(p.imagen, 900)" [depth]="mapa()" [alt]="p.nombre" priority />
              }
            </div>
            @if (modelo()) {
              <div class="flex gap-space-xs" role="group" aria-label="Vista">
                <button uiButton size="sm" type="button" [variant]="vista() === 'foto' ? 'primary' : 'outline'" (click)="vista.set('foto')">
                  <ui-icon name="image" [size]="16" />Foto
                </button>
                <button uiButton size="sm" type="button" [variant]="vista() === '3d' ? 'primary' : 'outline'" (click)="vista.set('3d')">
                  <ui-icon name="3d_rotation" [size]="16" />3D y realidad aumentada
                </button>
              </div>
            }
          </div>

          <div class="flex flex-col gap-space-md lg:col-span-5">
            <ui-badge [tone]="p.categoria === 'GPS' ? 'brand' : 'highlight'">{{ nombreCategoria(p.categoria) }}</ui-badge>
            <h1 class="text-headline-xl-mobile text-fg md:text-headline-xl">{{ nombreVisible(p.nombre) }}</h1>
            <p class="text-body-lg text-fg-muted">{{ p.descripcion }}</p>
            <p class="tnum text-display text-fg">{{ p.precio | cop }} <span class="text-label-md text-fg-subtle">COP, IVA incluido</span></p>
            @if (p.bajoPedido) {
              <p class="flex items-start gap-space-xs rounded-md bg-surface-2 p-space-sm text-body-md text-fg">
                <ui-icon name="schedule" [size]="20" class="mt-0.5 text-highlight" />
                <span><span class="block font-semibold">Bajo pedido</span>No lo tenemos en bodega: te confirmamos la fecha de entrega antes de cobrarte.</span>
              </p>
            }

            <div class="flex items-center gap-space-sm">
              <div class="flex items-center gap-1 rounded-md border border-line">
                <button uiIconButton variant="ghost" type="button" class="size-11" aria-label="Uno menos" (click)="cantidad.set(Math.max(1, cantidad() - 1))"><ui-icon name="remove" /></button>
                <span class="tnum w-8 text-center text-title-md" aria-live="polite">{{ cantidad() }}</span>
                <button uiIconButton variant="ghost" type="button" class="size-11" aria-label="Uno más" (click)="cantidad.set(Math.min(99, cantidad() + 1))"><ui-icon name="add" /></button>
              </div>
              <button uiButton size="lg" class="flex-1" type="button" (click)="agregar()"><ui-icon name="add_shopping_cart" />Agregar al carrito</button>
            </div>
            @if (agregado()) {
              <p role="status" class="flex items-center gap-space-xs text-body-md text-success">
                <ui-icon name="check_circle" [size]="18" />Listo. <a routerLink="/carrito" class="underline">Ver carrito</a>
              </p>
            }

            @if (kitPara(); as a) {
              <a uiButton variant="outline" routerLink="/personaliza" [queryParams]="{ activo: a.id, equipo: p.slug }">
                <ui-icon name="shield" [size]="18" />{{ usos().length > 1 ? 'Crea tu escudo con este equipo' : 'Crea el escudo de tu ' + a.nombre.toLowerCase() + ' con este equipo' }}
              </a>
            }

            <ui-card padding="md" class="flex flex-col gap-space-sm">
              <p class="flex items-start gap-space-sm text-body-md text-fg"><ui-icon name="menu_book" class="text-highlight" />{{ instalacion() }}</p>
              <a [routerLink]="['/manuales', p.slug]" class="flex items-center gap-space-sm text-body-md text-brand-text underline"><ui-icon name="description" class="text-highlight" />Ver el manual de uso de este equipo</a>
              @if (voltaje()) {
                <p class="flex items-start gap-space-sm text-body-md text-fg"><ui-icon name="bolt" class="text-highlight" />Opera de {{ voltaje() }}</p>
              }
              <p class="flex items-start gap-space-sm text-body-md text-fg"><ui-icon name="local_shipping" class="text-highlight" />Envío a toda Colombia con número de guía, cuando el equipo esté listo.</p>
              <p class="flex items-start gap-space-sm text-body-md text-fg"><ui-icon name="verified" class="text-highlight" />Garantía legal y derecho de retracto de 5 días hábiles.</p>
            </ui-card>

            @if (p.specs.length) {
              <div>
                <h2 class="text-title-lg text-fg">Características</h2>
                <ul class="mt-space-sm flex flex-wrap gap-space-xs">
                  @for (s of p.specs; track s) {
                    <li class="rounded-sm bg-surface-2 px-space-sm py-1 text-body-sm text-fg-muted">{{ s }}</li>
                  }
                </ul>
              </div>
            }
            @if (usos().length) {
              <div>
                <h2 class="text-title-lg text-fg">Sirve para</h2>
                <ul class="mt-space-sm flex flex-wrap gap-space-sm">
                  @for (a of usos(); track a.id) {
                    <li><a routerLink="/personaliza" [queryParams]="{ activo: a.id }" class="inline-flex items-center gap-1 text-body-md text-brand-text hover:underline"><ui-icon [name]="a.icono" [size]="18" />{{ a.nombre }}</a></li>
                  }
                </ul>
              </div>
            }
          </div>
        </div>

        @if (compatibles().length) {
          <section>
            <h2 class="text-headline-md text-fg">Funciona con</h2>
            <ul class="mt-space-md grid grid-cols-2 gap-space-md sm:grid-cols-3 lg:grid-cols-6">
              @for (c of compatibles(); track c.slug) {
                <li>
                  <a [routerLink]="['/producto', c.slug]" class="flex h-full flex-col gap-space-xs rounded-md border border-line bg-surface p-space-sm hover:border-brand">
                    <img [src]="cld(c.imagen, 240)" [alt]="c.nombre" loading="lazy" class="aspect-square w-full object-contain" />
                    <span class="text-title-sm text-fg">{{ nombreVisible(c.nombre) }}</span>
                    <span class="tnum text-body-sm text-fg-muted">{{ c.precio | cop }}</span>
                  </a>
                </li>
              }
            </ul>
          </section>
        }
      }
    </div>
  `,
})
export class ProductoPage {
  readonly slug = input.required<string>();

  private readonly cart = inject(CartService);
  private readonly tienda = inject(TiendaService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly Math = Math;
  protected readonly cld = cld;
  protected readonly nombreVisible = nombreVisible;
  protected readonly nombreCategoria = nombreCategoria;
  protected readonly producto = toSignal(toObservable(this.slug).pipe(switchMap((s) => this.tienda.producto(s))), {
    initialValue: undefined,
  });
  protected readonly cantidad = signal(1);
  protected readonly agregado = signal(false);
  protected readonly vista = signal<'foto' | '3d'>('foto');

  private readonly catalogo = toSignal(this.tienda.productos$, { initialValue: [] as Producto[] });
  protected readonly mapa = computed(() => this.producto()?.medios.find((m) => m.tipo === 'depth')?.url ?? null);
  protected readonly modelo = computed(() => this.producto()?.medios.find((m) => m.tipo === 'glb')?.url ?? null);
  protected readonly usos = computed(() => ACTIVOS.filter((a) => this.producto()?.activos.includes(a.id)));
  /** Primer espacio del configurador donde se usa este equipo. */
  protected readonly kitPara = computed(() => this.usos()[0]);
  /** Compatibles y requisitos según la base de datos (campos compatibles y requiere del producto). */
  protected readonly compatibles = computed(() => {
    const p = this.producto();
    if (!p) return [];
    const slugs = new Set([...p.compatibles, ...p.requiere].map((s) => s.toLowerCase()));
    return this.catalogo().filter((x) => slugs.has(x.slug.toLowerCase()));
  });
  protected readonly instalacion = computed(() => this.producto()?.instalacion ?? 'Te llega listo para conectar, con su manual paso a paso.');
  protected readonly voltaje = computed(() => this.producto()?.voltaje ?? null);

  constructor() {
    const titulo = inject(Title);
    effect(() => {
      const p = this.producto();
      if (p) titulo.setTitle(p.nombre + ' | Start IoT');
    });
    // <model-viewer> (~200 KB) se descarga solo cuando hay un modelo aprobado y el usuario abre la vista 3D.
    effect(() => {
      if (this.browser && this.vista() === '3d') import('@google/model-viewer');
    });
  }

  protected agregar(): void {
    const p = this.producto();
    if (!p) return;
    this.cart.add({ slug: p.slug, nombre: p.nombre, precio: p.precio, imagen: p.imagen }, this.cantidad());
    this.agregado.set(true);
  }
}
