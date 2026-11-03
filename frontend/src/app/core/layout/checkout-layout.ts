import { ChangeDetectionStrategy, Component, Injectable, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { UiButton, UiIcon, UiLogo, UiStatusPill } from '../../shared/ui';

/** Paso actual del checkout. La página de checkout lo actualiza; el header lo muestra. */
@Injectable({ providedIn: 'root' })
export class CheckoutProgress {
  readonly paso = signal(1);
  readonly pasos = ['Identificación', 'Entrega y dispositivo', 'Pago seguro'] as const;
}

/** Header reducido del checkout (referencia › page_06): seguridad, logo, pasos y soporte. Sin nav para no distraer. */
@Component({
  selector: 'app-checkout-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiButton, UiIcon, UiLogo, UiStatusPill],
  template: `
    <div class="border-b border-line bg-sunken">
      <div class="page-container flex h-9 items-center justify-between gap-space-md">
        <ui-status-pill tone="success" icon="lock">Conexión cifrada</ui-status-pill>
        <ui-status-pill class="hidden sm:inline-flex" tone="highlight" icon="verified_user">Compra protegida</ui-status-pill>
      </div>
    </div>
    <div class="page-container flex h-16 items-center gap-space-lg lg:h-20">
      <a routerLink="/" class="shrink-0 rounded-md" aria-label="Start IoT, inicio"><ui-logo [showTagline]="false" /></a>
      <span class="eyebrow hidden text-fg-subtle xl:inline">Checkout seguro</span>

      <ol class="mx-auto hidden items-center gap-space-sm md:flex" aria-label="Pasos de la compra">
        @for (nombre of progress.pasos; track nombre; let i = $index, last = $last) {
          @let n = i + 1;
          <li class="flex items-center gap-space-sm" [attr.aria-current]="n === progress.paso() ? 'step' : null">
            <span
              class="grid size-7 place-items-center rounded-full text-label-md font-bold tnum"
              [class]="
                n < progress.paso()
                  ? 'bg-success text-fg-inverse'
                  : n === progress.paso()
                    ? 'bg-brand text-on-brand shadow-glow'
                    : 'bg-raised text-fg-subtle'
              "
            >
              @if (n < progress.paso()) {
                <ui-icon name="check" [size]="16" />
              } @else {
                {{ n }}
              }
            </span>
            <span class="text-label-md" [class]="n === progress.paso() ? 'font-semibold text-fg' : 'text-fg-muted'">{{ nombre }}</span>
            @if (!last) {
              <span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
            }
          </li>
        }
      </ol>
      <p class="ml-auto text-label-md text-fg-muted md:hidden">Paso {{ progress.paso() }} de {{ progress.pasos.length }}</p>

      <a uiButton variant="ghost" size="sm" routerLink="/contacto" class="shrink-0">
        <ui-icon name="support_agent" [size]="18" /><span class="hidden sm:inline">Soporte</span>
      </a>
    </div>
  `,
  host: { class: 'sticky top-0 z-50 block border-b border-line bg-canvas/90 shadow-bar backdrop-blur-xl' },
})
export class CheckoutHeader {
  protected readonly progress = inject(CheckoutProgress);
}

/** Footer de una línea del checkout: confianza y legales. */
@Component({
  selector: 'app-checkout-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiStatusPill],
  template: `
    <div class="page-container flex flex-col items-center justify-between gap-space-md py-space-lg text-center lg:flex-row lg:text-left">
      <div class="flex flex-wrap items-center justify-center gap-space-lg">
        <ui-status-pill tone="success" icon="lock"><span class="text-fg-subtle">Pagos procesados por pasarela certificada</span></ui-status-pill>
        <ui-status-pill tone="highlight" icon="receipt_long"><span class="text-fg-subtle">Factura electrónica</span></ui-status-pill>
      </div>
      <nav aria-label="Legal" class="flex flex-wrap items-center justify-center gap-space-lg text-body-sm">
        <a routerLink="/legal/terminos" class="text-fg-muted hover:text-fg">Términos</a>
        <a routerLink="/legal/privacidad" class="text-fg-muted hover:text-fg">Privacidad y datos</a>
        <span class="text-fg-subtle">© {{ year }} Start IoT</span>
      </nav>
    </div>
  `,
  host: { class: 'block border-t border-line bg-sunken' },
})
export class CheckoutFooter {
  protected readonly year = new Date().getFullYear();
}

@Component({
  selector: 'app-checkout-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, CheckoutHeader, CheckoutFooter],
  template: `
    <app-checkout-header />
    <main id="contenido" class="flex-1"><router-outlet /></main>
    <app-checkout-footer />
  `,
  host: { class: 'flex min-h-dvh flex-col' },
})
export class CheckoutLayout {}
