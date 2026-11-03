import { booleanAttribute, ChangeDetectionStrategy, Component, Directive, computed, input, model } from '@angular/core';
import { UiIcon } from './icon';

/**
 * Estilo de control de formulario: 44 px, fondo hundido, anillo de foco de la marca.
 * Sobre input, select o textarea:  <input uiInput id="email" type="email" />
 */
@Directive({
  selector: 'input[uiInput], select[uiInput], textarea[uiInput]',
  host: { '[class]': 'classes()' },
})
export class UiInput {
  /** Deja espacio para el icono inicial de <ui-field>. */
  readonly withIcon = input(false, { transform: booleanAttribute });
  /** Deja espacio para la tecla de atajo de <ui-field>. */
  readonly withKbd = input(false, { transform: booleanAttribute });
  readonly multiline = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () =>
      'w-full rounded-md border border-line bg-sunken text-body-md text-fg placeholder:text-fg-subtle ' +
      'transition-[border-color,box-shadow] duration-150 focus:border-brand focus:ring-2 focus:ring-focus focus:outline-none ' +
      'aria-invalid:border-danger disabled:opacity-60 ' +
      (this.multiline() ? 'min-h-28 px-space-md py-space-sm ' : 'h-11 px-space-md ') +
      (this.withIcon() ? 'pl-10 ' : '') +
      (this.withKbd() ? 'pr-12' : ''),
  );
}

/**
 * Envoltorio de campo: etiqueta, icono inicial, atajo de teclado, ayuda y error.
 * El control va proyectado; conecta su `aria-describedby` con `{for}-hint` / `{for}-error`.
 */
@Component({
  selector: 'ui-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    @if (label()) {
      <label [attr.for]="for()" class="mb-space-xs block text-label-md font-semibold text-fg-muted">
        {{ label() }}
        @if (required()) {
          <span class="text-danger" aria-hidden="true">*</span>
        }
      </label>
    }
    <div class="relative">
      @if (icon()) {
        <ui-icon
          [name]="icon()"
          class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-subtle"
        />
      }
      <ng-content />
      @if (kbd()) {
        <kbd
          class="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded-xs bg-raised px-1.5 py-0.5 font-mono text-micro text-fg-subtle sm:block"
          >{{ kbd() }}</kbd
        >
      }
    </div>
    @if (error()) {
      <p [id]="for() + '-error'" class="mt-space-xs flex items-center gap-1 text-body-sm text-danger">
        <ui-icon name="error" [size]="14" />{{ error() }}
      </p>
    } @else if (hint()) {
      <p [id]="for() + '-hint'" class="mt-space-xs text-body-sm text-fg-subtle">{{ hint() }}</p>
    }
  `,
  host: { class: 'block' },
})
export class UiField {
  readonly for = input('');
  readonly label = input('');
  readonly hint = input('');
  readonly error = input('');
  readonly icon = input('');
  readonly kbd = input('');
  readonly required = input(false, { transform: booleanAttribute });
}

/** Interruptor (44×24, pill). Accesible como role="switch". */
@Component({
  selector: 'ui-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="checked()"
      [attr.aria-label]="label()"
      [disabled]="disabled()"
      (click)="checked.set(!checked())"
      class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 disabled:opacity-50"
      [class.bg-brand]="checked()"
      [class.bg-raised-2]="!checked()"
    >
      <span
        class="absolute top-0.75 left-0.75 size-4.5 rounded-full bg-white shadow-elev-1 transition-transform duration-150"
        [class.translate-x-5]="checked()"
      ></span>
    </button>
  `,
  host: { class: 'inline-flex' },
})
export class UiToggle {
  readonly checked = model(false);
  readonly label = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
}

/** Chip de filtro (aria-pressed). Con `removable` muestra la X y emite (remove). */
@Component({
  selector: 'button[uiChip]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon],
  template: `
    @if (icon()) {
      <ui-icon [name]="icon()" [size]="16" />
    }
    <ng-content />
    @if (removable()) {
      <ui-icon name="close" [size]="14" />
    }
  `,
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'removable() ? null : selected()',
    '[class]': 'classes()',
  },
})
export class UiChip {
  readonly selected = input(false, { transform: booleanAttribute });
  readonly removable = input(false, { transform: booleanAttribute });
  readonly icon = input('');

  protected readonly classes = computed(
    () =>
      'inline-flex h-9 shrink-0 cursor-pointer items-center gap-space-xs rounded-full border px-space-md text-label-md whitespace-nowrap transition-colors duration-150 ' +
      (this.removable()
        ? 'border-line bg-raised text-fg hover:border-danger'
        : this.selected()
          ? 'border-transparent bg-brand font-semibold text-on-brand'
          : 'border-line-strong bg-surface text-fg-muted hover:border-fg-subtle hover:text-fg'),
  );
}
