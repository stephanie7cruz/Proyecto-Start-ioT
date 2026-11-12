import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../auth/auth';
import { BrandService } from '../brand/brand.service';
import { NavItem } from '../brand/brands';
import {
  UiAvatar,
  UiBreadcrumb,
  UiCount,
  UiDrawer,
  UiField,
  UiIcon,
  UiIconButton,
  UiInput,
  UiLogo,
  UiSegmented,
  UiStatusPill,
} from '../../shared/ui';

export const ADMIN_NAV: NavItem[] = [
  { label: 'Resumen general', link: '/admin', icon: 'grid_view', exact: true },
  { label: 'Órdenes', link: '/admin/ordenes', icon: 'inventory_2' },
  { label: 'Catálogo y dispositivos', link: '/admin/catalogo', icon: 'memory' },
  { label: 'Despachos y logística', link: '/admin/despachos', icon: 'local_shipping' },
  { label: 'Pagos y facturación', link: '/admin/pagos', icon: 'account_balance' },
  { label: 'Gastos operativos', link: '/admin/gastos', icon: 'receipt_long' },
  { label: 'Márgenes y rentabilidad', link: '/admin/rentabilidad', icon: 'trending_up' },
  { label: 'Medios 3D', link: '/admin/medios', icon: 'view_in_ar' },
];

/** Sidebar del admin (referencia › page_14): marca, entorno, navegación, fuente de datos y usuario. */
@Component({
  selector: 'app-admin-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, UiAvatar, UiIcon, UiIconButton, UiLogo, UiStatusPill],
  template: `
    <div class="flex flex-col">
      <div class="flex flex-col gap-space-sm px-space-md py-space-lg">
        <a routerLink="/admin" class="flex w-fit flex-col gap-1 rounded-md" aria-label="Start IoT administración, inicio">
          <ui-logo brand="startiot" compact />
          <span class="eyebrow pl-10 text-fg-subtle">Admin portal</span>
        </a>
        <ui-status-pill boxed tone="highlight" dot="pulse">Entorno operativo</ui-status-pill>
      </div>

      <nav aria-label="Administración" class="px-space-sm">
        <ul class="flex flex-col gap-space-xs">
          @for (item of nav; track item.link) {
            <li>
              <a
                [routerLink]="item.link"
                routerLinkActive="bg-raised font-semibold text-highlight"
                [routerLinkActiveOptions]="{ exact: !!item.exact }"
                ariaCurrentWhenActive="page"
                (click)="navigate.emit()"
                class="flex h-11 items-center gap-space-sm rounded-sm px-space-sm text-body-md text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
              >
                <ui-icon [name]="item.icon!" />{{ item.label }}
              </a>
            </li>
          }
        </ul>
      </nav>
    </div>

    <div class="flex flex-col gap-space-sm bg-sunken p-space-sm">
      <div class="flex flex-col gap-1 rounded-sm bg-surface px-space-sm py-space-xs">
        <div class="flex items-center justify-between">
          <span class="eyebrow text-fg-muted">Fuente de datos</span>
          <ui-status-pill tone="success">API</ui-status-pill>
        </div>
        <span class="truncate text-body-sm text-fg">Postgres · /api/admin</span>
      </div>
      <div class="flex items-center justify-between gap-space-sm pt-space-xs">
        <div class="flex min-w-0 items-center gap-space-sm">
          <ui-avatar />
          <div class="flex min-w-0 flex-col">
            <span class="truncate text-label-md font-semibold text-fg">Administrador</span>
            <span class="truncate text-label-sm text-fg-subtle">Operaciones</span>
          </div>
        </div>
        <button uiIconButton variant="ghost" type="button" aria-label="Cerrar sesión" class="hover:text-danger" (click)="salir()">
          <ui-icon name="logout" />
        </button>
      </div>
    </div>
  `,
  host: { class: 'flex h-full flex-col justify-between overflow-y-auto bg-surface' },
})
export class AdminSidebar {
  protected readonly nav = ADMIN_NAV;
  readonly navigate = output();
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected salir(): void {
    this.auth.salir();
    this.router.navigateByUrl('/admin/ingresar');
  }
}

/** Barra superior del admin: menú (móvil), migas, buscador, modo de datos, notificaciones, rol y avatar. */
@Component({
  selector: 'app-admin-topbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiAvatar, UiBreadcrumb, UiCount, UiField, UiIcon, UiIconButton, UiInput, UiSegmented, UiStatusPill],
  template: `
    <button uiIconButton variant="ghost" type="button" class="-ml-2 lg:hidden" aria-label="Abrir menú de administración" (click)="menu.emit()">
      <ui-icon name="menu" />
    </button>
    <ui-breadcrumb class="min-w-0" [items]="crumbs()" />
    <form role="search" class="ml-auto hidden w-64 xl:block" (submit)="$event.preventDefault()">
      <ui-field icon="search" kbd="Ctrl K">
        <input uiInput withIcon withKbd type="search" placeholder="Buscar orden o SKU…" aria-label="Buscar en administración" class="h-9" />
      </ui-field>
    </form>
    <div class="ml-auto flex items-center gap-space-sm xl:ml-0">
      <ui-segmented class="hidden md:block" size="xs" [items]="modos" [(value)]="modo" label="Modo de datos" />
      <button uiIconButton type="button" aria-label="Notificaciones">
        <ui-icon name="notifications" class="text-brand-text" />
        <ui-count [value]="0" />
      </button>
      <ui-status-pill class="hidden lg:inline-flex" boxed tone="highlight" icon="verified_user">
        <span class="text-fg">Rol: Administrador</span>
      </ui-status-pill>
      <ui-avatar />
    </div>
  `,
  host: {
    class:
      'sticky top-0 z-40 flex h-16 items-center gap-space-md border-b border-line bg-surface-2/90 px-space-md shadow-bar backdrop-blur-xl lg:px-space-lg',
  },
})
export class AdminTopbar {
  private readonly brand = inject(BrandService);
  readonly menu = output();

  protected readonly modos = [
    { label: 'Producción', value: 'produccion' },
    { label: 'Demostración', value: 'demo' },
  ];
  protected readonly modo = signal('demo');
  protected readonly crumbs = computed(() => [
    { label: 'Start IoT', link: '/' },
    { label: 'Admin', link: '/admin' },
    { label: (this.brand.routeData()['title'] as string) ?? 'Resumen general' },
  ]);
}

/** Layout del admin: sidebar fijo de 288 px en escritorio, drawer en móvil. */
@Component({
  selector: 'app-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, AdminSidebar, AdminTopbar, UiDrawer],
  template: `
    <aside class="fixed inset-y-0 left-0 z-50 hidden w-72 border-r border-line shadow-bar lg:block">
      <app-admin-sidebar />
    </aside>

    <ui-drawer [(open)]="menu" title="Menú de administración" side="left">
      <span drawer-header class="eyebrow text-fg-subtle">Administración</span>
      <app-admin-sidebar class="-m-space-md min-h-full" (navigate)="menu.set(false)" />
    </ui-drawer>

    <div class="flex min-h-dvh flex-col lg:pl-72">
      <app-admin-topbar (menu)="menu.set(true)" />
      <main id="contenido" class="flex-1 px-space-md py-space-lg lg:px-space-lg"><router-outlet /></main>
    </div>
  `,
})
export class AdminLayout {
  protected readonly menu = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationStart))
      .subscribe(() => this.menu.set(false));
  }
}
