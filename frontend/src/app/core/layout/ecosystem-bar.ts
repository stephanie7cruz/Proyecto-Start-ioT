import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
import { BrandService } from '../brand/brand.service';
import { ECOSISTEMA } from '../brand/brands';
import { UiIcon, UiStatusPill } from '../../shared/ui';

/**
 * Franja superior del ecosistema (referencia: barra "Ecosistema:" del portal y "← Volver" de los sub-sitios).
 * El segmento activo es la marca de la ruta, no la URL: /producto/… o /carrito marcan "Tienda".
 */
@Component({
  selector: 'app-ecosystem-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiIcon, UiStatusPill],
  template: `
    @let cfg = brand.config();
    <div class="page-container flex h-9 items-center gap-space-sm">
      @if (cfg.volver) {
        <a
          [routerLink]="cfg.volver.link"
          class="inline-flex shrink-0 items-center gap-1 text-label-sm font-semibold text-fg-muted transition-colors hover:text-fg"
        >
          <ui-icon name="arrow_back" [size]="16" />
          <span class="hidden md:inline">{{ cfg.volver.label }}</span>
          <span class="md:hidden">Volver</span>
        </a>
        <span class="h-3 w-px shrink-0 bg-line-strong" aria-hidden="true"></span>
      } @else {
        <span class="eyebrow hidden shrink-0 text-fg-subtle sm:inline">Ecosistema:</span>
      }

      <nav aria-label="Ecosistema Start IoT" class="min-w-0 overflow-x-auto [scrollbar-width:none]">
        <ul class="flex items-center gap-space-xs">
          @for (item of ecosistema; track item.id) {
            <li>
              <a
                [routerLink]="item.link"
                [attr.data-brand]="item.id"
                [attr.aria-current]="item.id === brand.id() ? 'true' : null"
                class="inline-flex h-6 items-center rounded-sm px-space-sm text-label-sm whitespace-nowrap transition-colors"
                [class]="
                  item.id === brand.id()
                    ? 'bg-brand font-semibold text-on-brand'
                    : 'text-fg-muted hover:bg-surface-2 hover:text-fg'
                "
                >{{ item.label }}</a
              >
            </li>
          }
        </ul>
      </nav>

      <div class="ml-auto flex shrink-0 items-center gap-space-md">
        <ui-status-pill class="hidden md:inline-flex" [tone]="cfg.estado.tone" [dot]="cfg.estado.pulse ? 'pulse' : 'static'">
          {{ cfg.estado.label }}
        </ui-status-pill>
        <span class="hidden h-3 w-px bg-line-strong md:block" aria-hidden="true"></span>
        <button
          type="button"
          class="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg"
          [attr.aria-label]="theme.dark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          (click)="theme.toggleTheme()"
        >
          <ui-icon [name]="theme.dark() ? 'light_mode' : 'dark_mode'" [size]="16" />
        </button>
      </div>
    </div>
  `,
  host: { class: 'block border-b border-line bg-sunken' },
})
export class EcosystemBar {
  protected readonly brand = inject(BrandService);
  protected readonly theme = inject(ThemeService);
  protected readonly ecosistema = ECOSISTEMA;
}
