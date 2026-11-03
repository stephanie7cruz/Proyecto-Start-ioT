import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { ProposalService } from '../services/proposal.service';
import { BrandService } from '../brand/brand.service';
import { ECOSISTEMA } from '../brand/brands';
import { CartService } from '../cart/cart.service';
import { EcosystemBar } from './ecosystem-bar';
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
  UiSegmented,
} from '../../shared/ui';

/**
 * Header del portal y de los sub-sitios (referencia › page_01, 09, 10, 16).
 * Escritorio: logo · nav segmentada · buscador (Ctrl K) · bolsa · CTA · cuenta.
 * Menos de 1024 px: la nav, el buscador y el CTA pasan a un drawer.
 */
@Component({
  selector: 'app-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    EcosystemBar,
    UiAvatar,
    UiButton,
    UiCount,
    UiDrawer,
    UiField,
    UiIcon,
    UiIconButton,
    UiInput,
    UiLogo,
    UiSegmented,
  ],
  template: `
    @let cfg = brand.config();
    <header class="sticky top-0 z-50 border-b border-line bg-canvas/90 shadow-bar backdrop-blur-xl">
      <app-ecosystem-bar />

      <div class="page-container flex h-16 items-center gap-space-sm lg:h-20 lg:gap-space-lg">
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
          <ui-logo />
        </a>

        <ui-segmented class="hidden lg:block" [items]="cfg.nav" label="Principal" />

        <div class="flex-1" aria-hidden="true"></div>

        @if (cfg.buscador) {
          <form role="search" class="hidden w-full max-w-xs md:block xl:max-w-sm" (submit)="buscar($event, q.value)">
            <ui-field icon="search" kbd="Ctrl K">
              <input
                #q
                uiInput
                withIcon
                withKbd
                type="search"
                name="q"
                [placeholder]="cfg.buscador"
                aria-label="Buscar en la tienda"
              />
            </ui-field>
          </form>
        }

        <div class="flex shrink-0 items-center gap-space-sm">
          @if (cfg.bolsa; as bolsa) {
            <a uiIconButton [routerLink]="bolsa.link" [attr.aria-label]="bolsa.label + ': ' + count() + ' elementos'">
              <ui-icon [name]="bolsa.icon!" [size]="22" />
              <ui-count [value]="count()" />
            </a>
          }
          <a uiButton class="hidden sm:inline-flex" [routerLink]="cfg.cta.link" [fragment]="cfg.cta.fragment">
            <ui-icon [name]="cfg.cta.icon!" [size]="18" />{{ cfg.cta.label }}
          </a>
          <span class="hidden h-6 w-px bg-line-strong sm:block" aria-hidden="true"></span>
          <a
            routerLink="/cuenta"
            aria-label="Mi cuenta"
            class="flex items-center gap-1 rounded-md p-1 transition-colors hover:bg-surface"
          >
            <ui-avatar />
            <ui-icon name="expand_more" [size]="18" class="hidden text-fg-subtle md:inline-block" />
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
                routerLinkActive="bg-raised text-fg font-semibold"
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
          <li [attr.data-brand]="item.id">
            <a
              [routerLink]="item.link"
              class="flex h-11 items-center gap-space-sm rounded-md bg-transparent px-space-md text-body-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
              [attr.aria-current]="item.id === brand.id() ? 'true' : null"
            >
              <span class="size-2 rounded-full bg-brand" aria-hidden="true"></span>{{ item.label }}
            </a>
          </li>
        }
      </ul>

      <div drawer-footer class="border-t border-line p-space-md">
        <a uiButton block [routerLink]="cfg.cta.link" [fragment]="cfg.cta.fragment">
          <ui-icon [name]="cfg.cta.icon!" [size]="18" />{{ cfg.cta.label }}
        </a>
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

  /** Ctrl/⌘ + K enfoca el buscador (o abre el menú en móvil, donde el buscador vive en el drawer). */
  protected atajo(e: KeyboardEvent): void {
    if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || !this.brand.config().buscador) return;
    e.preventDefault();
    const input = this.search()?.nativeElement;
    if (input && input.offsetParent !== null) input.focus();
    else this.menu.set(true);
  }
}
