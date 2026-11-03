import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiIcon } from './icon';
import { TONE_TEXT, Tone } from './tones';

const PADDING = { none: '', sm: 'p-space-md', md: 'p-space-lg', lg: 'p-space-xl' } as const;

/**
 * Superficie base (DESIGN.md › Elevation):
 *   1 = tarjeta/lista · 2 = selector activo/hover de kit (borde de marca) · 3 = modal/alerta.
 * `selected` aplica el nivel 2 y el check de la esquina (selector de kits).
 */
@Component({
  selector: 'ui-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    @if (selected()) {
      <span class="absolute top-space-sm right-space-sm grid size-6 place-items-center rounded-full bg-brand text-on-brand">
        <ui-icon name="check" [size]="16" />
      </span>
    }
    <ng-content />
  `,
  host: { '[class]': 'classes()' },
})
export class UiCard {
  readonly level = input<1 | 2 | 3>(1);
  readonly padding = input<keyof typeof PADDING>('md');
  readonly interactive = input(false, { transform: booleanAttribute });
  readonly selected = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() => {
    const level = this.selected() ? 2 : this.level();
    const surface =
      level === 1 ? 'bg-surface border-line shadow-elev-1'
      : level === 2 ? 'bg-raised border-brand shadow-elev-2'
      : 'bg-raised border-line-strong shadow-elev-3';
    return (
      `relative block rounded-md border ${surface} ${PADDING[this.padding()]}` +
      (this.interactive() ? ' transition-colors duration-150 hover:bg-surface-2' : '')
    );
  });
}

/**
 * Encabezado de sección: eyebrow en mayúsculas, título, subtítulo y acciones a la derecha
 * (proyectar con el atributo `actions`).
 */
@Component({
  selector: 'ui-section-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    <div class="flex max-w-3xl flex-col gap-space-xs" [class.items-center]="center()" [class.mx-auto]="center()">
      @if (eyebrow()) {
        <p class="eyebrow inline-flex items-center gap-space-xs text-brand-text">
          @if (eyebrowIcon()) {
            <ui-icon [name]="eyebrowIcon()" [size]="16" />
          }
          {{ eyebrow() }}
        </p>
      }
      @if (level() === 1) {
        <h1 class="text-headline-xl-mobile text-fg md:text-headline-xl">{{ title() }}</h1>
      } @else {
        <h2 class="text-headline-xl-mobile text-fg md:text-headline-xl">{{ title() }}</h2>
      }
      @if (subtitle()) {
        <p class="text-body-lg text-fg-muted">{{ subtitle() }}</p>
      }
    </div>
    <ng-content select="[actions]" />
  `,
  host: {
    '[class]': "center() ? 'flex flex-col items-center gap-space-md text-center' : 'flex flex-col justify-between gap-space-md md:flex-row md:items-end'",
  },
})
export class UiSectionHeader {
  readonly eyebrow = input('');
  readonly eyebrowIcon = input('');
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly level = input<1 | 2>(2);
  readonly center = input(false, { transform: booleanAttribute });
}

/** Tarjeta de característica/categoría: icono en tile, título, texto y enlace con flecha. */
@Component({
  selector: 'ui-feature-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, RouterLink],
  template: `
    <div class="flex flex-col gap-space-md">
      <span
        class="grid size-12 place-items-center rounded-md bg-raised shadow-elev-1 transition-colors duration-150 group-hover:bg-brand group-hover:text-on-brand"
        [class]="iconTone()"
      >
        <ui-icon [name]="icon()" [size]="26" />
      </span>
      <div class="flex flex-col gap-space-xs">
        <h3 class="text-title-lg text-fg">{{ title() }}</h3>
        <p class="text-body-md text-fg-muted">{{ text() }}</p>
      </div>
      <ng-content />
    </div>
    @if (link()) {
      <a
        [routerLink]="link()"
        [fragment]="fragment() || undefined"
        class="mt-space-lg inline-flex items-center gap-space-xs text-title-md text-highlight transition-colors hover:text-brand-text"
      >
        {{ linkLabel() }}
        <ui-icon name="arrow_forward" [size]="18" />
      </a>
    }
  `,
  host: {
    class:
      'group flex h-full flex-col justify-between rounded-md border border-line bg-surface p-space-lg shadow-elev-1 transition-colors duration-300 hover:bg-surface-2',
  },
})
export class UiFeatureCard {
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly text = input('');
  readonly link = input('');
  readonly fragment = input('');
  readonly linkLabel = input('Ver más');
  readonly tone = input<Tone>('brand');

  protected readonly iconTone = computed(() => TONE_TEXT[this.tone()]);
}

/** Métrica: tarjeta (admin, AgentWallet) o tile compacto (HUD del hero). */
@Component({
  selector: 'ui-stat',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    <div class="flex items-start justify-between gap-space-sm">
      <span [class]="tile() ? 'text-label-sm text-fg-subtle' : 'eyebrow text-fg-muted'">{{ label() }}</span>
      @if (icon() && !tile()) {
        <ui-icon [name]="icon()" class="text-highlight" />
      }
    </div>
    <span class="tnum" [class]="valueClass()">{{ value() }}</span>
    @if (delta()) {
      <span class="inline-flex items-center gap-1 text-label-md font-semibold" [class]="deltaClass()">
        <ui-icon [name]="deltaIcon()" [size]="16" />{{ delta() }}
      </span>
    }
    @if (hint()) {
      <span class="text-body-sm text-fg-muted">{{ hint() }}</span>
    }
  `,
  host: { '[class]': 'hostClass()' },
})
export class UiStat {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly icon = input('');
  readonly delta = input('');
  readonly deltaIcon = input('trending_up');
  readonly hint = input('');
  readonly tone = input<Tone | 'default'>('default');
  readonly deltaTone = input<Tone>('highlight');
  /** Variante compacta para franjas de métricas (hero, configurador). */
  readonly tile = input(false, { transform: booleanAttribute });

  protected readonly hostClass = computed(() =>
    this.tile()
      ? 'flex flex-col gap-0.5 rounded-md bg-raised p-space-sm'
      : 'flex flex-col gap-space-xs rounded-md border border-line bg-surface p-space-md shadow-elev-1',
  );
  protected readonly valueClass = computed(() => {
    const t = this.tone();
    return (this.tile() ? 'text-title-md font-bold ' : 'text-mono-metric ') + (t === 'default' ? 'text-fg' : TONE_TEXT[t]);
  });
  protected readonly deltaClass = computed(() => TONE_TEXT[this.deltaTone()]);
}
