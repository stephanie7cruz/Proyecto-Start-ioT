import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
import { BRANDS } from '../brand/brands';
import { UiButton, UiIcon, UiStatusPill } from '../../shared/ui';

/**
 * Footer de 5 columnas (referencia › page_01): marca (2 col.) + 3 columnas de enlaces,
 * y barra inferior con © e indicadores. Igual en todo el portal (no cambia con la línea de negocio).
 */
@Component({
  selector: 'app-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiButton, UiIcon, UiStatusPill],
  template: `
    @let cfg = marca;
    <div class="page-container py-space-2xl">
      <div class="grid grid-cols-1 gap-space-xl md:grid-cols-2 lg:grid-cols-5">
        <div class="flex flex-col gap-space-md lg:col-span-2">
          <a routerLink="/" class="w-fit" aria-label="Start IoT, inicio">
            <img [src]="logo" alt="Start IoT" width="100" height="48" class="h-12 w-auto dark:brightness-0 dark:invert" />
          </a>
          <p class="max-w-sm text-body-md text-fg-muted">{{ cfg.footer.descripcion }}</p>
          <div class="flex flex-wrap items-center gap-space-sm pt-space-xs">
            @for (pill of cfg.footer.pills; track pill.label) {
              <ui-status-pill boxed [tone]="pill.tone ?? 'neutral'" [icon]="pill.icon ?? ''">{{ pill.label }}</ui-status-pill>
            }
          </div>
        </div>

        @for (col of cfg.footer.columnas; track col.titulo) {
          <nav [attr.aria-label]="col.titulo" class="flex flex-col gap-space-sm">
            <h2 class="text-title-md text-fg">{{ col.titulo }}</h2>
            <ul class="flex flex-col gap-space-xs">
              @for (link of col.links; track link.label) {
                <li>
                  <a
                    [routerLink]="link.link"
                    [fragment]="link.fragment"
                    class="inline-flex min-h-7 items-center text-body-md text-fg-muted transition-colors hover:text-fg"
                    >{{ link.label }}</a
                  >
                </li>
              }
            </ul>
          </nav>
        }
      </div>

      <div
        class="mt-space-xl flex flex-col items-center justify-between gap-space-md border-t border-line pt-space-lg text-center sm:flex-row sm:text-left"
      >
        <p class="text-body-sm text-fg-subtle">
          © {{ year }} {{ cfg.nombre }} · Ecosistema Start IoT. Todos los derechos reservados.
        </p>
        <ul class="flex flex-wrap items-center justify-center gap-space-lg">
          @for (item of cfg.footer.confianza; track item.label) {
            <li>
              <ui-status-pill [tone]="item.tone ?? 'highlight'" [icon]="item.icon ?? ''">
                <span class="text-fg-subtle">{{ item.label }}</span>
              </ui-status-pill>
            </li>
          }
          <li>
            <button uiButton variant="ghost" size="sm" type="button" (click)="theme.toggleTheme()">
              <ui-icon [name]="theme.dark() ? 'light_mode' : 'dark_mode'" [size]="16" />
              {{ theme.dark() ? 'Modo claro' : 'Modo oscuro' }}
            </button>
          </li>
        </ul>
      </div>
    </div>
  `,
  host: { class: 'block border-t border-line bg-sunken', 'data-brand': 'startiot' },
})
export class SiteFooter {
  protected readonly marca = BRANDS.startiot;
  protected readonly logo = 'https://res.cloudinary.com/dzlnnpdeu/image/upload/h_100,f_auto,q_auto/v1740524934/logoListo_k2hmwr.png';
  protected readonly theme = inject(ThemeService);
  protected readonly year = new Date().getFullYear();
}
