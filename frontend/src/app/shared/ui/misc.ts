import { booleanAttribute, ChangeDetectionStrategy, Component, Pipe, PipeTransform, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BrandService } from '../../core/brand/brand.service';
import { BRANDS, BrandId } from '../../core/brand/brands';
import { UiIcon } from './icon';

/** Pesos colombianos sin decimales: 185000 → "$185.000". */
@Pipe({ name: 'cop' })
export class CopPipe implements PipeTransform {
  private static readonly fmt = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  });

  transform(value: number | null | undefined): string {
    return value == null ? '' : CopPipe.fmt.format(value).replace(/\s/g, '');
  }
}

export interface Crumb {
  label: string;
  link?: string;
}

/** Migas de pan. El último elemento es la página actual. */
@Component({
  selector: 'ui-breadcrumb',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav aria-label="Ruta de navegación">
      <ol class="flex flex-wrap items-center gap-space-xs text-body-sm text-fg-muted">
        @for (c of items(); track c.label; let last = $last) {
          <li class="inline-flex items-center gap-space-xs">
            @if (last || !c.link) {
              <span [class]="last ? 'font-medium text-highlight' : 'text-fg'" [attr.aria-current]="last ? 'page' : null">
                {{ c.label }}
              </span>
            } @else {
              <a [routerLink]="c.link" class="text-fg transition-colors hover:text-brand-text">{{ c.label }}</a>
            }
            @if (!last) {
              <span class="text-fg-subtle" aria-hidden="true">/</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
})
export class UiBreadcrumb {
  readonly items = input.required<Crumb[]>();
}

/** Avatar circular con iniciales o icono de persona. */
@Component({
  selector: 'ui-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    @if (initials()) {
      {{ initials() }}
    } @else {
      <ui-icon name="person" [size]="size() === 'sm' ? 18 : 22" />
    }
  `,
  host: {
    class: 'grid shrink-0 place-items-center rounded-full bg-avatar font-semibold text-on-avatar',
    '[class.size-8]': "size() === 'sm'",
    '[class.text-label-md]': "size() === 'sm'",
    '[class.size-10]': "size() === 'md'",
    '[class.text-title-md]': "size() === 'md'",
  },
})
export class UiAvatar {
  readonly initials = input('');
  readonly size = input<'sm' | 'md'>('sm');
}

/**
 * Logo de marca de la referencia: tile con icono (o monograma) + wordmark en dos tonos + tagline.
 * Sin `brand` usa la marca activa de la ruta.
 */
@Component({
  selector: 'ui-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    <span
      class="grid shrink-0 place-items-center rounded-md bg-raised shadow-glow transition-colors group-hover:bg-raised-2"
      [class.size-10]="!compact()"
      [class.size-8]="compact()"
    >
      @if (cfg().monograma) {
        <span class="text-label-md font-bold tracking-tight text-brand-text">{{ cfg().monograma }}</span>
      } @else {
        <ui-icon [name]="cfg().icono" [size]="compact() ? 20 : 24" class="text-brand" />
      }
    </span>
    <span class="flex flex-col leading-none">
      <span
        class="font-bold tracking-tight text-fg uppercase"
        [class.text-headline-md]="!compact()"
        [class.text-title-md]="compact()"
      >
        {{ cfg().wordmark[0] }}<span class="text-brand-text">{{ cfg().wordmark[1] }}</span>
      </span>
      @if (!compact() && showTagline()) {
        <span class="text-label-sm text-fg-subtle">{{ cfg().tagline }}</span>
      }
    </span>
  `,
  host: { class: 'group inline-flex items-center gap-space-sm' },
})
export class UiLogo {
  private readonly brandService = inject(BrandService);

  readonly brand = input<BrandId | ''>('');
  readonly compact = input(false, { transform: booleanAttribute });
  readonly showTagline = input(true, { transform: booleanAttribute });

  protected readonly cfg = computed(() => BRANDS[this.brand() || this.brandService.id()]);
}

/** Bloque gris animado para estados de carga. Dimensiones con clases: <ui-skeleton class="h-6 w-40" />. */
@Component({
  selector: 'ui-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
  host: { class: 'block animate-pulse rounded-md bg-raised', 'aria-hidden': 'true' },
})
export class UiSkeleton {}

/** Estado vacío: icono, título, texto y acciones proyectadas. */
@Component({
  selector: 'ui-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    <span class="grid size-14 place-items-center rounded-lg bg-raised text-brand-text shadow-glow">
      <ui-icon [name]="icon()" [size]="28" />
    </span>
    <h2 class="text-headline-md text-fg">{{ title() }}</h2>
    @if (text()) {
      <p class="max-w-md text-body-md text-fg-muted">{{ text() }}</p>
    }
    <div class="mt-space-sm flex flex-wrap justify-center gap-space-sm"><ng-content /></div>
  `,
  host: {
    class: 'flex flex-col items-center gap-space-sm rounded-lg border border-dashed border-line-strong bg-surface px-space-lg py-space-2xl text-center',
  },
})
export class UiEmptyState {
  readonly icon = input('inventory_2');
  readonly title = input.required<string>();
  readonly text = input('');
}

/** Banda de llamada a la acción al final de página. Acciones proyectadas con el atributo `actions`. */
@Component({
  selector: 'ui-cta-band',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    <div class="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-brand/15 blur-3xl"></div>
    <div class="relative flex flex-col gap-space-sm">
      @if (eyebrow()) {
        <p class="eyebrow inline-flex items-center gap-space-xs text-highlight">
          <ui-icon [name]="eyebrowIcon()" [size]="16" />{{ eyebrow() }}
        </p>
      }
      <h2 class="text-headline-xl-mobile text-fg md:text-headline-xl">{{ title() }}</h2>
      @if (text()) {
        <p class="max-w-2xl text-body-lg text-fg-muted">{{ text() }}</p>
      }
    </div>
    <div class="relative flex flex-wrap gap-space-sm lg:justify-end"><ng-content select="[actions]" /></div>
  `,
  host: {
    class:
      'relative grid items-center gap-space-lg overflow-hidden rounded-lg border border-line bg-surface p-space-lg shadow-elev-1 md:p-space-xl lg:grid-cols-[1fr_auto]',
  },
})
export class UiCtaBand {
  readonly eyebrow = input('');
  readonly eyebrowIcon = input('support_agent');
  readonly title = input.required<string>();
  readonly text = input('');
}
