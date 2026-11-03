import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandService } from '../brand/brand.service';
import { BRANDS, ECOSISTEMA } from '../brand/brands';
import { UiIcon } from '../../shared/ui';

/**
 * Menú "Ecosistema" junto al logo: reemplaza la segunda barra. Lista las 5 marcas con su color,
 * marca la actual y se cierra con Esc, al hacer clic fuera o al elegir.
 */
@Component({
  selector: 'app-ecosystem-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiIcon],
  template: `
    <button
      type="button"
      class="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md px-space-sm text-label-md font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
      [class.bg-surface-2]="open()"
      [class.text-fg]="open()"
      aria-haspopup="true"
      aria-controls="menu-ecosistema"
      [attr.aria-expanded]="open()"
      (click)="open.set(!open())"
    >
      <ui-icon name="apps" [size]="18" />
      <span>Ecosistema</span>
      <ui-icon name="expand_more" [size]="16" class="transition-transform" [class.rotate-180]="open()" />
    </button>

    @if (open()) {
      <div
        id="menu-ecosistema"
        class="absolute top-full left-0 z-50 mt-2 w-80 rounded-lg border border-line bg-raised p-space-sm shadow-elev-3"
      >
        <p class="eyebrow px-space-sm pt-space-xs pb-space-sm text-fg-subtle">Ecosistema Start IoT</p>
        <ul class="flex flex-col gap-0.5">
          @for (item of items; track item.id) {
            @let actual = item.id === brand.id();
            <li [attr.data-brand]="item.id" class="bg-transparent">
              <a
                [routerLink]="item.link"
                (click)="open.set(false)"
                [attr.aria-current]="actual ? 'true' : null"
                class="flex items-center gap-space-sm rounded-md p-space-sm transition-colors hover:bg-surface-2"
                [class.bg-surface-2]="actual"
              >
                <span class="grid size-9 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-text">
                  @if (brands[item.id].monograma) {
                    <span class="text-label-md font-bold">{{ brands[item.id].monograma }}</span>
                  } @else {
                    <ui-icon [name]="brands[item.id].icono" />
                  }
                </span>
                <span class="flex min-w-0 flex-col">
                  <span class="text-title-md text-fg">{{ item.label }}</span>
                  <span class="truncate text-body-sm text-fg-muted">{{ item.descripcion }}</span>
                </span>
                @if (actual) {
                  <ui-icon name="check" [size]="18" class="ml-auto text-brand-text" />
                }
              </a>
            </li>
          }
        </ul>
      </div>
    }
  `,
  host: {
    class: 'relative',
    '(document:click)': 'clickFuera($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
})
export class EcosystemMenu {
  private readonly el = inject(ElementRef<HTMLElement>);
  protected readonly brand = inject(BrandService);
  protected readonly items = ECOSISTEMA;
  protected readonly brands = BRANDS;
  protected readonly open = signal(false);

  protected clickFuera(e: MouseEvent): void {
    if (this.open() && !this.el.nativeElement.contains(e.target as Node)) this.open.set(false);
  }
}
