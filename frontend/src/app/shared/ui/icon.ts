import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Icono de Material Symbols Outlined (la familia de la referencia).
 * Decorativo por defecto (aria-hidden). Con `label` se anuncia como imagen.
 */
@Component({
  selector: 'ui-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ name() }}`,
  host: {
    class: 'material-symbols-outlined inline-block shrink-0 overflow-hidden text-center align-middle',
    '[class.icon-filled]': 'filled()',
    '[style.font-size.px]': 'size()',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    '[attr.aria-hidden]': 'label() ? null : "true"',
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    translate: 'no',
  },
})
export class UiIcon {
  readonly name = input.required<string>();
  readonly size = input<number>(20);
  readonly filled = input(false, { transform: booleanAttribute });
  readonly label = input<string>('');
}
