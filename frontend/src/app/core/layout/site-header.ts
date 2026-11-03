import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { ThemeService } from '../../../core/services/theme.service';
import { ProposalService } from '../services/proposal.service';
import { BrandService } from '../brand/brand.service';
import { ECOSISTEMA } from '../brand/brands';
import { CartService } from '../cart/cart.service';
import { EcosystemMenu } from './ecosystem-menu';
import {
  UiAvatar,
  UiButton,
  UiCount,
  UiDrawer,
  UiField,
  UiIcon,
  UiIconButton,
  UiInput,
  UiLogo,
} from '../../shared/ui';

/**
 * Header único del portal y de los sub-sitios: una sola fila.
 * Escritorio: logo · Ecosistema ▾ · nav · buscador · bolsa · CTA · cuenta.
 * Menos de 1024 px: hamburguesa + logo + bolsa + cuenta; nav, buscador, ecosistema y CTA van al drawer.
 */
@Component({
  selector: 'app-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    EcosystemMenu,
    UiAvatar,
    UiButton,
    UiCount,
    UiDrawer,
    UiField,
    UiIcon,
    UiIconButton,
    UiInput,
    UiLogo,
  ],
  template: `
    @let cfg = brand.config();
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

        <a [routerLink]="cfg.inicio" class="shrink-0 rounded-md" [attr.aria-label]="cfg.nombre + ', inicio'">
          <ui-logo [showTagline]="false" />
        </a>

        <app-ecosystem-menu class="hidden lg:block" />
        <span class="hidden h-6 w-px bg-line-strong lg:block" aria-hidden="true"></span>

        <nav aria-label="Principal" class="hidden h-full lg:block">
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
          <form role="search" class="hidden w-full max-w-64 xl:block 2xl:max-w-xs" (submit)="buscar($event, q.value)">
            <ui-field icon="search" kbd="Ctrl K">
              <input
                #q
                uiInput
                withIcon
                withKbd
                type="search"
                name="q"
                class="h-10"
                [placeholder]="cfg.buscador"
                aria-label="Buscar en la tienda"
              />
            </ui-field>
          </form>
          <button
            uiIconButton
            variant="ghost"
            type="button"
            class="hidden md:inline-flex xl:hidden"
            aria-label="Buscar"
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
          <a uiButton class="hidden sm:inline-flex" [routerLink]="cfg.cta.link" [fragment]="cfg.cta.fragment">
            <ui-icon [name]="cfg.cta.icon!" [size]="18" />{{ cfg.cta.label }}
          </a>
          <a routerLink="/cuenta" aria-label="Mi cuenta" class="rounded-full p-1 transition-colors hover:bg-surface-2">
            <ui-avatar />
          </a>
        </div>
      </div>
    </header>

    <ui-drawer [(open)]="menu" title="Menú principal" side="left">
      <a drawer-header [routerLink]="cfg.inicio" (click)="menu.set(false)"><ui-logo compact /></a>

      @if (cfg.buscador) {
        <form role="search" class="mb-space-lg" (submit)="buscar($event, qm.value)">
          <ui-field icon="search">
            <input #qm uiInput withIcon type="search" name="q" [placeholder]="cfg.buscador" aria-label="Buscar en la tienda" />
          </ui-field>
        </form>
      }

      <nav aria-label="Principal (móvil)">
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

      <p class="eyebrow mt-space-xl mb-space-sm px-space-md text-fg-subtle">Ecosistema Start IoT</p>
      <ul class="flex flex-col gap-space-xs">
        @for (item of ecosistema; track item.id) {
          <li [attr.data-brand]="item.id" class="bg-transparent">
            <a
              [routerLink]="item.link"
              class="flex h-11 items-center gap-space-sm rounded-md px-space-md text-body-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
              [attr.aria-current]="item.id === brand.id() ? 'true' : null"
            >
              <span class="size-2 rounded-full bg-brand" aria-hidden="true"></span>{{ item.label }}
              @if (item.id === brand.id()) {
                <ui-icon name="check" [size]="18" class="ml-auto text-brand-text" />
              }
            </a>
          </li>
        }
      </ul>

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
    '(document:keydown)': 'atajo($event)',
  },
})
export class SiteHeader {
  protected readonly brand = inject(BrandService);
  protected readonly theme = inject(ThemeService);
  private readonly cart = inject(CartService);
  private readonly proposal = inject(ProposalService);
  private readonly router = inject(Router);
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('q');

  protected readonly menu = signal(false);
  protected readonly ecosistema = ECOSISTEMA;
  protected readonly count = computed(() =>
    this.brand.config().bolsa?.fuente === 'propuesta' ? this.proposal.itemCount() : this.cart.count(),
  );

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationStart)).subscribe(() => this.menu.set(false));
  }

  protected buscar(e: Event, q: string): void {
    e.preventDefault();
    this.menu.set(false);
    this.router.navigate(['/tienda'], { queryParams: q.trim() ? { q: q.trim() } : {} });
  }

  /** Ctrl/⌘ + K enfoca el buscador (o abre el menú, donde vive el buscador en pantallas angostas). */
  protected atajo(e: KeyboardEvent): void {
    if (e.key?.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || !this.brand.config().buscador) return;
    e.preventDefault();
    const input = this.search()?.nativeElement;
    if (input && input.offsetParent !== null) input.focus();
    else this.menu.set(true);
  }
}
