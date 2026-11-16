import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CopPipe, UiButton, UiCard, UiEmptyState, UiIcon, UiIconButton } from '../../shared/ui';
import { CATALOGO_LOCAL, TiendaService } from '../../core/services/tienda.service';
import { PLANES, cld } from '../personaliza/configurador.data';

@Component({
  selector: 'app-carrito',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, CopPipe, UiButton, UiCard, UiEmptyState, UiIcon, UiIconButton],
  template: `
    <div class="page-container flex flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      <div>
        <p class="eyebrow text-brand-text">Carrito</p>
        <h1 class="mt-space-xs text-headline-xl-mobile text-fg md:text-headline-xl">Tu pedido</h1>
      </div>

      @if (!cart.list().length) {
        <ui-empty-state icon="shopping_bag" title="Tu carrito está vacío" text="Arma tu kit sobre tu vehículo y lo verás aquí.">
          <a uiButton routerLink="/personaliza"><ui-icon name="tune" [size]="18" />Arma tu kit</a>
          <a uiButton variant="outline" routerLink="/tienda">Ver la tienda</a>
        </ui-empty-state>
      } @else {
        <div class="grid items-start gap-space-lg lg:grid-cols-12">
          <div class="flex min-w-0 flex-col gap-space-md lg:col-span-8">
          <ul class="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
            @for (i of cart.list(); track i.slug) {
              <li class="flex items-center gap-space-sm p-space-sm sm:gap-space-md sm:p-space-md">
                @if (i.imagen) {
                  <img [ngSrc]="cld(i.imagen, 160)" width="72" height="72" [alt]="i.nombre" class="size-14 shrink-0 rounded-md bg-surface-2 object-contain p-1 sm:size-18" />
                } @else {
                  <span class="grid size-14 shrink-0 place-items-center rounded-md bg-highlight-soft text-highlight sm:size-18">
                    <ui-icon name="satellite_alt" [size]="28" />
                  </span>
                }
                <div class="min-w-0 flex-1">
                  <p class="line-clamp-2 text-title-md text-fg">{{ i.nombre }}</p>
                  @if (i.detalle) {
                    <p class="truncate text-body-sm text-fg-muted">{{ i.detalle }}</p>
                  }
                  <p class="tnum mt-1 text-body-sm text-fg-subtle">{{ i.precio | cop }} c/u</p>
                </div>
                <div class="flex items-center gap-1">
                  <button uiIconButton variant="ghost" type="button" class="size-9" [attr.aria-label]="'Uno menos de ' + i.nombre" (click)="cart.setCantidad(i.slug, i.cantidad - 1)">
                    <ui-icon name="remove" />
                  </button>
                  <span class="tnum w-7 text-center text-title-md text-fg">{{ i.cantidad }}</span>
                  <button uiIconButton variant="ghost" type="button" class="size-9" [attr.aria-label]="'Uno más de ' + i.nombre" (click)="cart.setCantidad(i.slug, i.cantidad + 1)">
                    <ui-icon name="add" />
                  </button>
                </div>
                <p class="tnum hidden w-28 text-right text-title-md font-bold text-fg sm:block">{{ i.precio * i.cantidad | cop }}</p>
                <button uiIconButton variant="ghost" type="button" class="size-9" [attr.aria-label]="'Quitar ' + i.nombre" (click)="cart.remove(i.slug)">
                  <ui-icon name="delete" [size]="20" />
                </button>
              </li>
            }
          </ul>

          @if (sinGps(); as aviso) {
            <div role="alert" class="flex flex-col gap-space-sm rounded-lg border border-danger/40 bg-danger/10 p-space-md sm:flex-row sm:items-center">
              <ui-icon name="error" class="text-danger" />
              <p class="flex-1 text-body-md text-fg"><span class="block text-title-md">Falta el GPS</span>{{ aviso }}</p>
              <a uiButton size="sm" routerLink="/personaliza"><ui-icon name="tune" [size]="18" />Elegir GPS</a>
            </div>
          }
          @if (sinPlan(); as falta) {
            <div class="flex flex-col gap-space-sm rounded-lg border border-highlight/40 bg-highlight-soft p-space-md sm:flex-row sm:items-center">
              <ui-icon name="satellite_alt" class="text-highlight" />
              <p class="flex-1 text-body-md text-fg">
                <span class="block text-title-md">{{ falta === 1 ? 'Tu rastreador necesita' : 'Tus ' + falta + ' rastreadores necesitan' }} un plan</span>
                Sin plan no reportan en la app. Plan Start: {{ mensual | cop }} al mes por equipo, con 7 alertas.
              </p>
              <button uiButton size="sm" type="button" (click)="agregarPlan(falta)"><ui-icon name="add" [size]="18" />Agregar 3 meses</button>
            </div>
          }
          </div>

          <ui-card padding="md" class="lg:sticky lg:top-20 lg:col-span-4">
            <h2 class="text-headline-md text-fg">Resumen</h2>
            <dl class="mt-space-md flex flex-col gap-space-xs text-body-md">
              <div class="flex justify-between">
                <dt class="text-fg-muted">Productos ({{ cart.count() }})</dt>
                <dd class="tnum text-fg">{{ cart.total() | cop }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-fg-muted">Envío</dt>
                <dd class="text-fg">Incluido</dd>
              </div>
              <div class="mt-space-xs flex items-baseline justify-between border-t border-line pt-space-sm">
                <dt class="text-title-md text-fg">Total</dt>
                <dd class="tnum text-headline-lg text-fg">{{ cart.total() | cop }}</dd>
              </div>
            </dl>
            @if (sinGps()) {
              <button uiButton size="lg" block class="mt-space-md" type="button" disabled><ui-icon name="lock" />Continuar al pago</button>
              <p class="mt-space-xs text-body-sm text-danger">Agrega un GPS o quita lo que lo necesita.</p>
            } @else {
              <a uiButton size="lg" block class="mt-space-md" routerLink="/checkout"><ui-icon name="lock" />Continuar al pago</a>
            }
            <a uiButton variant="link" size="sm" class="mt-space-sm" routerLink="/personaliza">
              <ui-icon name="tune" [size]="16" />Armar otro kit
            </a>
          </ui-card>
        </div>
      }
    </div>
  `,
})
export class Carrito {
  protected readonly cart = inject(CartService);
  protected readonly cld = cld;
  protected readonly mensual = PLANES.start.mensual;
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });

  private readonly gps = computed(() =>
    this.cart.list().filter((i) => this.productos().find((p) => p.slug === i.slug)?.categoria === 'GPS'),
  );
  /** Accesorios o planes sin un GPS que los reciba (el backend también lo rechaza). */
  protected readonly sinGps = computed(() => {
    const nGps = this.gps().reduce((n, i) => n + i.cantidad, 0);
    const planes = this.cart.list().filter((i) => i.slug.startsWith('plan-')).reduce((n, i) => n + i.cantidad, 0);
    const accesorios = this.cart.list().filter((i) => this.productos().find((p) => p.slug === i.slug)?.categoria === 'ACCESORIO');
    if (!nGps && accesorios.length) return accesorios.map((a) => a.nombre).join(', ') + ' se conecta' + (accesorios.length > 1 ? 'n' : '') + ' a un GPS y en tu carrito no hay ninguno.';
    if (planes > nGps) return `Tienes ${planes} plan${planes > 1 ? 'es' : ''} de rastreo y ${nGps} GPS: cada plan cubre un GPS.`;
    return '';
  });
  /** Rastreadores en el carrito sin plan de rastreo que los cubra. */
  protected readonly sinPlan = computed(() => {
    const planes = this.cart.list().filter((i) => i.slug.startsWith('plan-')).reduce((n, i) => n + i.cantidad, 0);
    return Math.max(0, this.gps().reduce((n, i) => n + i.cantidad, 0) - planes);
  });

  protected agregarPlan(cantidad: number): void {
    // ponytail: plan Start para compras sueltas; el configurador aplica Starter/Enterprise según la cantidad y el activo.
    const activo = this.productos().find((p) => p.slug === this.gps()[0]?.slug)?.activos[0] ?? 'carro';
    this.cart.add(
      { slug: `plan-start-${activo}-3`, nombre: 'Plan Start · 3 meses', precio: this.mensual * 3, imagen: '', detalle: 'Rastreo en tiempo real · por equipo' },
      cantidad,
    );
  }
}
