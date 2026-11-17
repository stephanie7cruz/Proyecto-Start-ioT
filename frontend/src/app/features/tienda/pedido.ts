import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { Seguimiento, TiendaService, mensajeError } from '../../core/services/tienda.service';
import { CopPipe, UiBreadcrumb, UiButton, UiCard, UiField, UiIcon, UiInput, UiSkeleton } from '../../shared/ui';

const PASOS = [
  { estado: 'PENDIENTE', titulo: 'Pedido recibido', icono: 'receipt_long' },
  { estado: 'PAGADO', titulo: 'Pago confirmado', icono: 'credit_score' },
  { estado: 'DESPACHADO', titulo: 'En camino', icono: 'local_shipping' },
  { estado: 'ENTREGADO', titulo: 'Entregado', icono: 'home' },
] as const;

/** /pedido y /pedido/:codigo — seguimiento público. Mientras el pago está pendiente consulta cada 5 s (Wompi avisa por webhook). */
@Component({
  selector: 'app-pedido',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CopPipe, UiBreadcrumb, UiButton, UiCard, UiField, UiIcon, UiInput, UiSkeleton],
  template: `
    <div class="page-container flex max-w-4xl flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      <ui-breadcrumb [items]="[{ label: 'Inicio', link: '/' }, { label: 'Seguimiento de pedido' }]" />
      @if (!codigo()) {
        <h1 class="text-headline-xl-mobile text-fg md:text-headline-xl">Sigue tu pedido</h1>
        <form class="flex flex-col gap-space-sm sm:flex-row sm:items-start" (submit)="$event.preventDefault(); buscar(cod.value)">
          <ui-field for="cod" label="Código del pedido" hint="Lo encuentras en el correo de confirmación (SIO-XXXXXXXX)." class="flex-1">
            <input uiInput #cod id="cod" required pattern="[Ss][Ii][Oo]-[A-Za-z0-9]{8}" placeholder="SIO-XXXXXXXX" />
          </ui-field>
          <button uiButton type="submit" class="sm:mt-6"><ui-icon name="search" [size]="18" />Buscar</button>
        </form>
      } @else if (error()) {
        <ui-card padding="lg" class="flex flex-col items-start gap-space-sm">
          <h1 class="text-headline-md text-fg">No encontramos el pedido {{ codigo() }}</h1>
          <p class="text-body-md text-fg-muted">Revisa el código o escríbenos.</p>
          <a uiButton variant="outline" routerLink="/pedido">Buscar otro</a>
        </ui-card>
      } @else if (!pedido()) {
        <ui-skeleton class="h-72 w-full" />
      } @else {
        @let p = pedido()!;
        <div>
          <p class="eyebrow text-brand-text">Pedido {{ p.codigo }}</p>
          <h1 class="mt-space-xs text-headline-xl-mobile text-fg md:text-headline-xl">
            @switch (p.estado) {
              @case ('PENDIENTE') { Hola {{ p.nombre }}, esperamos la confirmación del pago }
              @case ('RECHAZADO') { El pago no fue aprobado }
              @case ('CANCELADO') { Pedido cancelado }
              @default { ¡Gracias, {{ p.nombre }}! }
            }
          </h1>
        </div>

        @if (p.estado === 'PENDIENTE' || p.estado === 'RECHAZADO') {
          <ui-card padding="md" class="flex flex-col items-start gap-space-sm" [class.border-danger]="p.estado === 'RECHAZADO'">
            <p class="text-body-md text-fg">
              {{ p.estado === 'RECHAZADO' ? 'Puedes pagar este mismo pedido con otro medio de pago.' : '¿Cerraste la pasarela o el pago no terminó? Puedes pagar este mismo pedido ahora.' }}
            </p>
            <button uiButton type="button" [disabled]="pagando()" (click)="pagar(p.codigo)">
              <ui-icon name="lock" [size]="18" />{{ pagando() ? 'Abriendo el pago…' : 'Pagar ahora' }}
            </button>
            @if (pagoError()) {
              <p role="alert" class="text-body-sm text-danger">{{ pagoError() }}</p>
            }
          </ui-card>
        }
        @if (p.estado !== 'RECHAZADO') {
          <ol class="grid gap-space-sm sm:grid-cols-4" aria-label="Estado del pedido">
            @for (s of pasos; track s.estado; let i = $index) {
              <li class="flex items-center gap-space-sm rounded-lg border p-space-md transition-colors duration-500 sm:flex-col sm:items-start"
                [class]="i <= paso() ? 'border-brand bg-brand-soft' : 'border-line bg-surface'" [attr.aria-current]="i === paso() ? 'step' : null">
                <span class="grid size-10 place-items-center rounded-full transition-colors duration-500"
                  [class]="i <= paso() ? 'bg-brand text-on-brand' : 'bg-raised text-fg-subtle'">
                  <ui-icon [name]="i < paso() ? 'check' : s.icono" [size]="20" />
                </span>
                <span class="text-title-md" [class]="i <= paso() ? 'text-fg' : 'text-fg-subtle'">{{ s.titulo }}</span>
                @if (i === paso() && p.estado === 'PENDIENTE') {
                  <span class="text-body-sm text-fg-muted motion-safe:animate-pulse">Confirmando…</span>
                }
              </li>
            }
          </ol>
          @if (p.guia) {
            <ui-card padding="md">
              <p class="text-body-md text-fg">Guía <strong class="tnum">{{ p.guia }}</strong>@if (p.transportadora) { · {{ p.transportadora }} }</p>
            </ui-card>
          }
        }

        <ui-card padding="md">
          <h2 class="text-title-lg text-fg">Detalle · entrega en {{ p.ciudad }}</h2>
          <ul class="mt-space-sm flex flex-col divide-y divide-line">
            @for (i of p.items; track i.slug) {
              <li class="flex justify-between gap-space-sm py-space-xs text-body-md">
                <span class="text-fg">{{ i.cantidad }} × {{ i.nombre }}</span>
                <span class="tnum text-fg-muted">{{ i.precioUnitario * i.cantidad | cop }}</span>
              </li>
            }
          </ul>
          <p class="mt-space-sm flex justify-between border-t border-line pt-space-sm text-title-md">
            <span>Total</span><span class="tnum">{{ p.total | cop }}</span>
          </p>
        </ui-card>
        <p class="text-body-sm text-fg-subtle">¿Dudas? <a routerLink="/contacto" class="text-brand-text underline">Escríbenos</a> con tu código {{ p.codigo }}.</p>
      }
    </div>
  `,
})
export class PedidoPage {
  readonly codigo = input<string>();

  private readonly tienda = inject(TiendaService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly pasos = PASOS;
  protected readonly pedido = signal<Seguimiento | null>(null);
  protected readonly error = signal(false);
  protected readonly pagando = signal(false);
  protected readonly pagoError = signal('');
  protected readonly paso = computed(() => PASOS.findIndex((s) => s.estado === this.pedido()?.estado));

  constructor() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let intentos = 0;
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
    effect(() => {
      const codigo = this.codigo();
      clearTimeout(timer);
      this.pedido.set(null);
      this.error.set(false);
      intentos = 0;
      if (!codigo || !this.browser) return;
      const cargar = () =>
        this.tienda.seguimiento(codigo).subscribe({
          next: (p) => {
            this.pedido.set(p);
            if (['PAGADO', 'DESPACHADO', 'ENTREGADO'].includes(p.estado)) this.cart.clear();
            if (p.estado === 'PENDIENTE' && ++intentos < 36) timer = setTimeout(cargar, 5000);
          },
          error: () => this.error.set(true),
        });
      cargar();
    });
  }

  /** Mismo pedido, nuevo intento de pago (POST /api/pedidos/{codigo}/pago). */
  protected pagar(codigo: string): void {
    this.pagando.set(true);
    this.pagoError.set('');
    this.tienda.reintentarPago(codigo).subscribe({
      next: (r) => {
        if (r.checkoutUrl && this.browser) location.assign(r.checkoutUrl);
        else {
          this.pagando.set(false);
          this.pagoError.set('El pago en línea no está disponible en este momento. Escríbenos con tu código ' + codigo + ' y te enviamos el enlace de pago.');
        }
      },
      error: (e) => {
        this.pagando.set(false);
        this.pagoError.set(mensajeError(e));
      },
    });
  }

  protected buscar(codigo: string): void {
    if (/^sio-[a-z0-9]{8}$/i.test(codigo.trim())) this.router.navigate(['/pedido', codigo.trim().toUpperCase()]);
  }
}
