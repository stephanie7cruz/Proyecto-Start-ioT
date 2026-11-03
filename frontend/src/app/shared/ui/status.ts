import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TONE_SOFT, TONE_SOLID, TONE_TEXT, Tone } from './tones';
import { UiIcon } from './icon';

export type DotMode = 'static' | 'pulse' | 'flash';

/** Punto de estado (DESIGN.md › Status Badges): pulse = en vivo, static = simulado, flash = alerta. */
@Component({
  selector: 'ui-status-dot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mode() === 'pulse') {
      <span class="absolute inset-0 rounded-full bg-current opacity-60 animate-ping"></span>
    }
    <span class="relative size-2 rounded-full bg-current" [class.animate-flash]="mode() === 'flash'"></span>
  `,
  host: { class: 'relative inline-flex size-2 shrink-0', 'aria-hidden': 'true' },
})
export class UiStatusDot {
  readonly mode = input<DotMode>('static');
}

/**
 * Badge compacto (22 px, 11 px, mayúsculas).
 *   <ui-badge tone="success" dot="pulse">En línea</ui-badge>
 *   <ui-badge tone="brand" solid>Top ventas</ui-badge>
 */
@Component({
  selector: 'ui-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiStatusDot, UiIcon],
  template: `
    @if (dot()) {
      <ui-status-dot [mode]="dot() || 'static'" />
    }
    @if (icon()) {
      <ui-icon [name]="icon()" [size]="14" />
    }
    <ng-content />
  `,
  host: { '[class]': 'classes()' },
})
export class UiBadge {
  readonly tone = input<Tone>('neutral');
  readonly solid = input(false, { transform: booleanAttribute });
  readonly dot = input<DotMode | ''>('');
  readonly icon = input('');
  readonly uppercase = input(true, { transform: booleanAttribute });

  protected readonly classes = computed(
    () =>
      'inline-flex h-5.5 items-center gap-1.5 rounded-sm px-2 text-label-sm font-semibold whitespace-nowrap ' +
      (this.uppercase() ? 'uppercase tracking-wider ' : '') +
      (this.solid() ? TONE_SOLID : TONE_SOFT)[this.tone()],
  );
}

/**
 * Indicador de estado con texto, sin caja o en caja (barra del ecosistema, footer, sidebar).
 *   <ui-status-pill tone="highlight" dot="pulse">Envíos a toda Colombia</ui-status-pill>
 */
@Component({
  selector: 'ui-status-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiStatusDot, UiIcon],
  template: `
    @if (icon()) {
      <ui-icon [name]="icon()" [size]="14" />
    } @else {
      <ui-status-dot [mode]="dot()" />
    }
    <span><ng-content /></span>
  `,
  host: { '[class]': 'classes()' },
})
export class UiStatusPill {
  readonly tone = input<Tone>('highlight');
  readonly dot = input<DotMode>('static');
  readonly icon = input('');
  readonly boxed = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () =>
      'inline-flex items-center gap-space-xs text-label-sm font-semibold whitespace-nowrap ' +
      TONE_TEXT[this.tone()] +
      (this.boxed() ? ' rounded-sm bg-surface px-space-sm py-1' : ''),
  );
}

/** Contador sobre un icon-button (carrito, notificaciones). */
@Component({
  selector: 'ui-count',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ value() > 99 ? '99+' : value() }}`,
  host: {
    class:
      'absolute top-1 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-micro font-bold text-on-brand tnum',
    '[class.hidden]': 'value() < 1',
    'aria-hidden': 'true',
  },
})
export class UiCount {
  readonly value = input(0);
}
