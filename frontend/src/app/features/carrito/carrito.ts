import { NgOptimizedImage, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, PLATFORM_ID } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { whatsapp } from '../../core/brand/empresa';
import { CopPipe, UiButton, UiCard, UiEmptyState, UiIcon, UiIconButton } from '../../shared/ui';
import { Producto, TiendaService } from '../../core/services/tienda.service';
import { cld } from '../personaliza/configurador.data';

@Component({
  selector: 'app-carrito',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, CopPipe, UiButton, UiCard, UiEmptyState, UiIcon, UiIconButton],
  template: `
    <div class="page-container flex flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      <div>
        <h1 class="text-headline-xl-mobile text-fg md:text-headline-xl">Tu cotización</h1>
      </div>

      @if (!cart.list().length) {
        <ui-empty-state icon="shopping_bag" title="Tu carrito está vacío" text="Crea el escudo de tu vehículo, tu casa o tu finca y lo verás aquí.">
          <a uiButton routerLink="/personaliza"><ui-icon name="shield" [size]="18" />Crea tu escudo</a>
          <a uiButton variant="outline" routerLink="/tienda">Ver la tienda</a>
        </ui-empty-state>
      } @else {
        <div class="grid items-start gap-space-lg lg:grid-cols-12">
          <div class="flex min-w-0 flex-col gap-space-md lg:col-span-8">
          <ul class="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
            @for (i of cart.list(); track i.slug) {
              <li class="flex flex-wrap items-center gap-space-sm p-space-sm sm:flex-nowrap sm:gap-space-md sm:p-space-md">
                @if (i.imagen) {
                  <img [ngSrc]="cld(i.imagen, 160)" width="72" height="72" [alt]="i.nombre" class="size-14 shrink-0 rounded-md bg-surface-2 object-contain p-1 sm:size-18" />
                } @else {
                  <span class="grid size-14 shrink-0 place-items-center rounded-md bg-highlight-soft text-highlight sm:size-18">
                    <ui-icon name="satellite_alt" [size]="28" />
                  </span>
                }
                <!-- En el celular el nombre ocupa la fila y la cantidad baja: así el nombre se lee completo. -->
                <div class="min-w-0 flex-1 basis-[calc(100%-4.5rem)] sm:basis-auto">
                  <p class="line-clamp-2 text-title-md text-fg">{{ i.nombre }}</p>
                  @if (i.detalle) {
                    <p class="truncate text-body-sm text-fg-muted">{{ i.detalle }}</p>
                  }
                  <p class="tnum mt-1 text-body-sm text-fg-subtle">{{ i.precio | cop }} c/u</p>
                </div>
                <div class="ml-[4rem] flex items-center gap-1 sm:ml-0">
                  <button uiIconButton variant="ghost" type="button" class="size-9" [attr.aria-label]="'Uno menos de ' + i.nombre" (click)="cart.setCantidad(i.slug, i.cantidad - 1)">
                    <ui-icon name="remove" />
                  </button>
                  <span class="tnum w-7 text-center text-title-md text-fg">{{ i.cantidad }}</span>
                  <button uiIconButton variant="ghost" type="button" class="size-9" [attr.aria-label]="'Uno más de ' + i.nombre" [disabled]="alTope(i.slug, i.cantidad)" (click)="cart.setCantidad(i.slug, i.cantidad + 1)">
                    <ui-icon name="add" />
                  </button>
                </div>
                <p class="tnum hidden w-28 text-right text-title-md font-bold text-fg sm:block">{{ i.precio * i.cantidad | cop }}</p>
                <button uiIconButton variant="ghost" type="button" class="ml-auto size-9 sm:ml-0" [attr.aria-label]="'Quitar ' + i.nombre" (click)="cart.remove(i.slug)">
                  <ui-icon name="delete" [size]="20" />
                </button>
              </li>
            }
          </ul>

          @if (sinExistencias(); as aviso) {
            <div role="alert" class="flex items-start gap-space-sm rounded-lg border border-danger/40 bg-danger/10 p-space-md">
              <ui-icon name="inventory_2" class="mt-0.5 text-danger" />
              <p class="flex-1 text-body-md text-fg"><span class="block text-title-md">No hay tantas unidades</span>{{ aviso }} Baja la cantidad para poder pedir.</p>
            </div>
          }
          @if (sinGps(); as aviso) {
            <div role="alert" class="flex flex-col gap-space-sm rounded-lg border border-danger/40 bg-danger/10 p-space-md sm:flex-row sm:items-center">
              <ui-icon name="error" class="text-danger" />
              <p class="flex-1 text-body-md text-fg"><span class="block text-title-md">Falta lo que necesita para funcionar</span>{{ aviso }}</p>
              <a uiButton size="sm" routerLink="/personaliza"><ui-icon name="shield" [size]="18" />Completar en Crea tu escudo</a>
            </div>
          }
          <div class="flex items-start gap-space-sm rounded-lg border border-line bg-surface p-space-md">
            <ui-icon name="menu_book" class="mt-0.5 text-highlight" />
            <p class="flex-1 text-body-md text-fg">
              <span class="block text-title-md">Tu compra incluye los manuales de uso</span>
              Cada equipo llega con su guía paso a paso para conectarlo y usarlo. Puedes verlas desde ya.
            </p>
            <a uiButton size="sm" variant="outline" routerLink="/manuales">Ver manuales</a>
          </div>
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
            <!-- Pago en línea bloqueado (IOT-CAT-03): el pedido se confirma por WhatsApp, con fecha de entrega. -->
            <div class="mt-space-md flex flex-col gap-space-sm rounded-md bg-surface-2 p-space-sm" role="note">
              <p class="flex items-start gap-space-xs text-body-md text-fg">
                <ui-icon name="schedule" [size]="20" class="mt-0.5 text-highlight" />
                <span><span class="block font-semibold">Bajo pedido</span>Consulta la fecha de entrega al cotizar.</span>
              </p>
              <p class="flex items-start gap-space-xs text-body-md text-fg">
                <ui-icon name="lock_clock" [size]="20" class="mt-0.5 text-highlight" />
                <span><span class="block font-semibold">El pago en línea aún no está habilitado</span>Consulta el precio y la disponibilidad sin compromiso.</span>
              </p>
            </div>
            @if (!confirmado()) {
              <button uiButton size="lg" block type="button" disabled>Cotizar por WhatsApp</button>
              @if (tienda.catalogoCaido()) {
                <p role="alert">No pudimos confirmar precios y existencias.</p>
                <button uiButton type="button" (click)="tienda.recargar()">Reintentar</button>
              } @else {
                <p role="status">Confirmando precios y existencias…</p>
              }
            } @else if (sinGps() || sinExistencias()) {
              <button uiButton size="lg" block class="mt-space-md" type="button" disabled><ui-icon name="chat" />Cotizar por WhatsApp</button>
              <p class="mt-space-xs text-body-sm text-danger">
                {{ sinExistencias() ? 'Baja la cantidad a las unidades disponibles.' : 'Agrega lo que falta o quita el equipo que lo necesita.' }}
              </p>
            } @else {
              <a uiButton size="lg" block class="mt-space-md" [href]="pedidoWhatsapp()" target="_blank" rel="noopener"><ui-icon name="chat" />Cotizar por WhatsApp</a>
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
  protected readonly tienda = inject(TiendaService);
  private readonly productos = toSignal(this.tienda.productos$, { initialValue: [] as Producto[] });
  protected readonly confirmado = computed(() =>
    this.tienda.estadoCatalogo() === 'listo' &&
    this.cart.list().every(i => this.productos().some(p => p.slug === i.slug && p.precio === i.precio)),
  );

  constructor() {
    // Al volver desde otra ruta o hidratar SSR, confirmar el carrito contra el feed actual.
    if (isPlatformBrowser(inject(PLATFORM_ID)) && this.cart.list().length && this.tienda.estadoCatalogo() === 'listo') {
      this.tienda.recargar();
    }
  }

  /** Mensaje con el pedido completo: así no hay que volver a escribirlo en el chat. */
  protected readonly pedidoWhatsapp = computed(() => {
    const cop = (n: number) => '$' + Math.round(n).toLocaleString('es-CO');
    const lineas = this.cart.list().map((i) => `- ${i.cantidad} x ${i.nombre} (${cop(i.precio * i.cantidad)})`);
    return whatsapp(['Hola, quiero cotizar estos productos en la tienda de Start:', ...lineas, `Total: ${cop(this.cart.total())}`].join('\n'));
  });

  /** Unidades informadas del producto; null = bajo pedido, sin límite. */
  protected stockDe(slug: string): number | null {
    return this.productos().find((p) => p.slug === slug)?.stock ?? null;
  }

  /** true si ya se pidieron todas las unidades informadas (el botón «uno más» se apaga). */
  protected alTope(slug: string, cantidad: number): boolean {
    const stock = this.stockDe(slug);
    return stock !== null && cantidad >= stock;
  }

  /** Con existencias informadas no se pide más de lo que hay (el backend también lo rechaza con 422). */
  protected readonly sinExistencias = computed(() =>
    this.cart
      .list()
      .map((i) => ({ i, stock: this.stockDe(i.slug) }))
      .filter(({ i, stock }) => stock !== null && i.cantidad > stock)
      .map(({ i, stock }) => (stock === 1 ? `Solo queda 1 unidad de ${i.nombre}.` : `Solo quedan ${stock} unidades de ${i.nombre}.`))
      .join(' '),
  );

  private readonly gps = computed(() =>
    this.cart.list().filter((i) => this.productos().find((p) => p.slug === i.slug)?.categoria === 'GPS'),
  );
  /** Accesorios sin un GPS que los reciba (el backend también lo rechaza). */
  protected readonly sinGps = computed(() => {
    const nGps = this.gps().reduce((n, i) => n + i.cantidad, 0);
    const accesorios = this.cart.list().filter((i) => this.productos().find((p) => p.slug === i.slug)?.categoria === 'ACCESORIO');
    if (!nGps && accesorios.length) return accesorios.map((a) => a.nombre).join(', ') + ' se conecta' + (accesorios.length > 1 ? 'n' : '') + ' a un GPS y en tu carrito no hay ninguno.';
    // Lo que cada equipo necesita para funcionar (ramal, fuente, memoria, panel…): el backend también lo exige.
    const enCarrito = new Set(this.cart.list().map((i) => i.slug));
    const faltan = this.cart.list().flatMap((i) => {
      const p = this.productos().find((x) => x.slug === i.slug);
      return (p?.requiere ?? []).filter((r) => !enCarrito.has(r)).map((r) => `${p!.nombre} necesita ${this.productos().find((x) => x.slug === r)?.nombre ?? r.toUpperCase()}`);
    });
    if (faltan.length) return [...new Set(faltan)].join('; ') + '.';
    return '';
  });
}
