import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CopPipe, UiButton, UiCard, UiEmptyState, UiIcon, UiIconButton } from '../../shared/ui';
import { cld } from '../personaliza/configurador.data';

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
          <ul class="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface lg:col-span-8">
            @for (i of cart.list(); track i.slug) {
              <li class="flex items-center gap-space-md p-space-md">
                @if (i.imagen) {
                  <img [ngSrc]="cld(i.imagen, 160)" width="72" height="72" [alt]="i.nombre" class="size-18 shrink-0 rounded-md bg-surface-2 object-contain p-1" />
                } @else {
                  <span class="grid size-18 shrink-0 place-items-center rounded-md bg-highlight-soft text-highlight">
                    <ui-icon name="satellite_alt" [size]="28" />
                  </span>
                }
                <div class="min-w-0 flex-1">
                  <p class="truncate text-title-md text-fg">{{ i.nombre }}</p>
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

          <ui-card padding="md" class="lg:sticky lg:top-20 lg:col-span-4">
            <h2 class="text-headline-md text-fg">Resumen</h2>
            <dl class="mt-space-md flex flex-col gap-space-xs text-body-md">
              <div class="flex justify-between">
                <dt class="text-fg-muted">Productos ({{ cart.count() }})</dt>
                <dd class="tnum text-fg">{{ cart.total() | cop }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-fg-muted">Envío</dt>
                <dd class="text-fg">Se calcula al pagar</dd>
              </div>
              <div class="mt-space-xs flex items-baseline justify-between border-t border-line pt-space-sm">
                <dt class="text-title-md text-fg">Total</dt>
                <dd class="tnum text-headline-lg text-fg">{{ cart.total() | cop }}</dd>
              </div>
            </dl>
            <a uiButton size="lg" block class="mt-space-md" routerLink="/checkout"><ui-icon name="lock" />Continuar al pago</a>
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
}
