import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { ThemeService } from '../../../core/services/theme.service';
import { BrandService } from '../brand/brand.service';
import { BRANDS, NAV_GRUPOS } from '../brand/brands';
import { CartService } from '../cart/cart.service';
import { NavGrupo } from './ecosystem-menu';
import {
  UiAvatar,
  UiButton,
  UiCount,
  UiDrawer,
  UiField,
  UiIcon,
  UiIconButton,
  UiInput,
} from '../../shared/ui';

/**
 * Header único del portal y de los sub-sitios: una sola fila.
 * Escritorio: logo · Ecosistema ▾ · nav · buscar · bolsa · CTA · cuenta.
 * Menos de 1024 px: hamburguesa + logo + bolsa + cuenta; nav, buscador, ecosistema y CTA van al drawer.
 */
@Component({
  selector: 'app-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    NavGrupo,
    UiAvatar,
    UiButton,
    UiCount,
    UiDrawer,
    UiField,
    UiIcon,
    UiIconButton,
    UiInput,
  ],
  template: `
    @let cfg = portal;
    <header class="sticky top-0 z-50 border-b border-line bg-canvas/95 backdrop-blur-xl">
      <div class="page-container flex h-16 items-center gap-space-sm lg:gap-space-md">
        <button
          uiIconButton
          variant="ghost"
          type="button"
          class="-ml-2 lg:hidden"
          aria-label="Abrir menú"
          aria-haspopup="dialog"
          (click)="menu.set(true)"
        >
          <ui-icon name="menu" />
        </button>

        <a routerLink="/" class="shrink-0 rounded-md" aria-label="Start IoT, inicio">
          <img [src]="logo" alt="" width="100" height="48" class="h-10 w-auto dark:brightness-0 dark:invert" />
        </a>

        <!-- Menús por línea: mismos en todo el portal, cada uno con los colores de su línea -->
        <div class="hidden items-center lg:flex">
          @for (g of grupos; track g.id) {
            <app-nav-grupo [grupo]="g" />
          }
        </div>
        <span class="hidden h-6 w-px bg-line-strong xl:block" aria-hidden="true"></span>

        <nav aria-label="Principal" class="hidden h-full xl:block">
          <ul class="flex h-full items-center">
            @for (item of cfg.nav; track item.label) {
              <li class="h-full">
                <a
                  [routerLink]="item.link"
                  [fragment]="item.fragment"
                  routerLinkActive="font-semibold text-fg after:bg-brand"
                  [routerLinkActiveOptions]="{ exact: !!item.exact || !!item.fragment }"
                  ariaCurrentWhenActive="page"
                  class="relative inline-flex h-full items-center px-space-sm text-label-md font-medium whitespace-nowrap text-fg-muted transition-colors after:absolute after:inset-x-space-sm after:bottom-0 after:h-0.5 after:rounded-full hover:text-fg xl:px-space-md xl:after:inset-x-space-md"
                  >{{ item.label }}</a
                >
              </li>
            }
          </ul>
        </nav>

        <div class="flex-1" aria-hidden="true"></div>

        @if (cfg.buscador) {
          <button
            uiIconButton
            variant="ghost"
            type="button"
            class="max-sm:hidden"
            aria-label="Buscar (Ctrl K)"
            (click)="menu.set(true)"
          >
            <ui-icon name="search" />
          </button>
        }

        <div class="flex shrink-0 items-center gap-space-xs sm:gap-space-sm">
          @if (cfg.bolsa; as bolsa) {
            <a uiIconButton variant="ghost" [routerLink]="bolsa.link" [attr.aria-label]="bolsa.label + ': ' + count() + ' elementos'">
              <ui-icon [name]="bolsa.icon!" [size]="22" />
              <ui-count [value]="count()" />
            </a>
          }
          <a uiButton class="max-sm:hidden" [routerLink]="cfg.cta.link" [fragment]="cfg.cta.fragment">
            <ui-icon [name]="cfg.cta.icon!" [size]="18" />{{ cfg.cta.label }}
          </a>
          <a routerLink="/cuenta" aria-label="Mi cuenta" class="rounded-full p-1 transition-colors hover:bg-surface-2">
            <ui-avatar />
          </a>
        </div>
      </div>
    </header>

    <ui-drawer [(open)]="menu" title="Menú principal" side="left">
      <a drawer-header routerLink="/" aria-label="Start IoT, inicio" (click)="menu.set(false)"><img [src]="logo" alt="" width="100" height="48" class="h-9 w-auto dark:brightness-0 dark:invert" /></a>

      @if (cfg.buscador) {
        <form role="search" class="mb-space-lg" (submit)="buscar($event, qm.value)">
          <ui-field icon="search">
            <input #qm uiInput withIcon autofocus type="search" name="q" [placeholder]="cfg.buscador" aria-label="Buscar en la tienda" />
          </ui-field>
        </form>
      }


      @for (g of grupos; track g.id) {
        <section [attr.data-brand]="g.marca" class="mt-space-lg bg-transparent" [attr.aria-label]="g.label">
          <p class="mb-space-xs flex items-center gap-space-xs px-space-md text-label-md font-semibold text-fg">
            <span class="size-2 rounded-full bg-brand-gradient" aria-hidden="true"></span>{{ g.label }}
          </p>
          <ul class="flex flex-col">
            @for (o of g.opciones; track o.label) {
              <li [attr.data-brand]="o.marca" class="bg-transparent">
                <a
                  [routerLink]="o.link"
                  [fragment]="o.fragment"
                  class="flex min-h-11 items-center gap-space-sm rounded-md px-space-md py-space-xs text-body-md text-fg-muted transition-colors hover:bg-brand-soft hover:text-fg"
                >
                  <ui-icon [name]="o.icon" [size]="20" class="text-brand-text" />{{ o.label }}
                </a>
              </li>
            }
          </ul>
        </section>
      }

      <nav aria-label="Principal (móvil)" class="mt-space-lg border-t border-line pt-space-md">
        <ul class="flex flex-col gap-space-xs">
          @for (item of cfg.nav; track item.label) {
            <li>
              <a
                [routerLink]="item.link"
                [fragment]="item.fragment"
                routerLinkActive="bg-brand-soft font-semibold text-brand-text"
                [routerLinkActiveOptions]="{ exact: !!item.exact || !!item.fragment }"
                ariaCurrentWhenActive="page"
                class="flex h-11 items-center rounded-md px-space-md text-title-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
                >{{ item.label }}</a
              >
            </li>
          }
        </ul>
      </nav>

      <div drawer-footer class="flex flex-col gap-space-sm border-t border-line p-space-md">
        <a uiButton block [routerLink]="cfg.cta.link" [fragment]="cfg.cta.fragment">
          <ui-icon [name]="cfg.cta.icon!" [size]="18" />{{ cfg.cta.label }}
        </a>
        <button uiButton variant="ghost" block type="button" (click)="theme.toggleTheme()">
          <ui-icon [name]="theme.dark() ? 'light_mode' : 'dark_mode'" [size]="18" />
          {{ theme.dark() ? 'Modo claro' : 'Modo oscuro' }}
        </button>
      </div>
    </ui-drawer>
  `,
  host: {
    class: 'contents',
    'data-brand': 'startiot',
    '(document:keydown)': 'atajo($event)',
  },
})
export class SiteHeader {
  protected readonly brand = inject(BrandService);
  protected readonly theme = inject(ThemeService);
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);

  protected readonly menu = signal(false);
  /** El nav es el mismo en todo el portal: no cambia con la línea de negocio. */
  protected readonly portal = BRANDS.startiot;
  protected readonly grupos = NAV_GRUPOS;
  /** Logo real (estrella cian→violeta), el mismo del footer; no cambia con la ruta. */
  protected readonly logo = 'https://res.cloudinary.com/dzlnnpdeu/image/upload/h_100,f_auto,q_auto/v1740524934/logoListo_k2hmwr.png';
  /** La bolsa del nav lleva siempre al carrito: el contador es el del carrito (antes en Start AI mostraba la propuesta). */
  protected readonly count = this.cart.count;

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationStart)).subscribe(() => this.menu.set(false));
  }

  protected buscar(e: Event, q: string): void {
    e.preventDefault();
    this.menu.set(false);
    this.router.navigate(['/tienda'], { queryParams: q.trim() ? { q: q.trim() } : {} });
  }

  /** Ctrl/⌘ + K abre el menú con el buscador enfocado. */
  protected atajo(e: KeyboardEvent): void {
    if (e.key?.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || !this.brand.config().buscador) return;
    e.preventDefault();
    this.menu.set(true);
  }
}
