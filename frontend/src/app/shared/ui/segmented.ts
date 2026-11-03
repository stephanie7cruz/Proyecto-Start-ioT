import { booleanAttribute, ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, model } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';
import { UiIcon } from './icon';

export interface SegmentItem {
  label: string;
  /** Con `link` el segmento es navegación (routerLink + aria-current). Sin link es una opción seleccionable. */
  link?: string;
  fragment?: string;
  exact?: boolean;
  value?: string;
  icon?: string;
}

const SIZES = {
  xs: 'h-6 px-space-sm text-label-sm',
  sm: 'h-8 px-space-md text-label-sm',
  md: 'h-9 px-space-md text-label-md',
} as const;

const ACTIVE = {
  neutral: 'bg-raised text-fg font-semibold shadow-elev-1',
  brand: 'bg-brand text-on-brand font-semibold',
} as const;

const EXACT: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };
const SUBSET: IsActiveMatchOptions = { paths: 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };
const WITH_FRAGMENT: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', fragment: 'exact', matrixParams: 'ignored' };

/**
 * Control segmentado de la referencia: nav principal, selector del ecosistema, tipo de activo, Producción/Simulado.
 * Modo navegación: items con `link`. Modo selección: items con `value` + `[(value)]` (radiogroup con flechas).
 */
@Component({
  selector: 'ui-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, UiIcon],
  template: `
    @if (navMode()) {
      <nav [attr.aria-label]="label()" [class]="track()">
        @for (item of items(); track item.label) {
          <a
            [routerLink]="item.link"
            [fragment]="item.fragment"
            [routerLinkActive]="activeClass()"
            [routerLinkActiveOptions]="matchOptions(item)"
            ariaCurrentWhenActive="page"
            [class]="itemClass()"
          >
            @if (item.icon) {
              <ui-icon [name]="item.icon" [size]="16" />
            }
            {{ item.label }}
          </a>
        }
      </nav>
    } @else {
      <div role="radiogroup" [attr.aria-label]="label()" [class]="track()" (keydown)="onKey($event)">
        @for (item of items(); track item.value) {
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="item.value === value()"
            [tabIndex]="item.value === value() ? 0 : -1"
            [class]="itemClass() + (item.value === value() ? ' ' + activeClass() : '')"
            (click)="value.set(item.value!)"
          >
            @if (item.icon) {
              <ui-icon [name]="item.icon" [size]="16" />
            }
            {{ item.label }}
          </button>
        }
      </div>
    }
  `,
  host: { class: 'block max-w-full' },
})
export class UiSegmented {
  private readonly el = inject(ElementRef<HTMLElement>);

  readonly items = input.required<SegmentItem[]>();
  readonly value = model<string>('');
  readonly label = input.required<string>();
  readonly size = input<keyof typeof SIZES>('md');
  readonly active = input<keyof typeof ACTIVE>('neutral');
  /** Pista con fondo (nav principal) o sin ella (barra del ecosistema). */
  readonly framed = input(true, { transform: booleanAttribute });

  protected readonly navMode = computed(() => this.items().some((i) => i.link !== undefined));
  protected readonly activeClass = computed(() => ACTIVE[this.active()]);
  protected readonly track = computed(
    () =>
      'flex items-center gap-space-xs overflow-x-auto [scrollbar-width:none] ' +
      (this.framed() ? 'w-fit max-w-full rounded-md bg-surface/70 p-1' : ''),
  );
  protected readonly itemClass = computed(
    () =>
      'inline-flex shrink-0 items-center gap-space-xs rounded-sm whitespace-nowrap text-fg-muted transition-colors duration-150 hover:bg-surface-2 hover:text-fg ' +
      SIZES[this.size()],
  );

  protected matchOptions(item: SegmentItem): IsActiveMatchOptions {
    if (item.fragment) return WITH_FRAGMENT;
    return item.exact ? EXACT : SUBSET;
  }

  protected onKey(e: KeyboardEvent): void {
    const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const items = this.items();
    const i = items.findIndex((it) => it.value === this.value());
    const last = items.length - 1;
    const next =
      e.key === 'Home' ? 0 : e.key === 'End' ? last
      : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i >= last ? 0 : i + 1)
      : i <= 0 ? last : i - 1;
    this.value.set(items[next].value!);
    queueMicrotask(() => this.el.nativeElement.querySelectorAll('button')[next]?.focus());
  }
}
