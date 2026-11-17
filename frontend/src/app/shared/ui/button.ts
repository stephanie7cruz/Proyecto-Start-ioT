import { booleanAttribute, Directive, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex items-center justify-center gap-space-sm rounded-md font-semibold whitespace-nowrap select-none cursor-pointer ' +
  'transition-[background-color,color,box-shadow,border-color] duration-150 ease-standard ' +
  'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50';

const VARIANTS: Record<ButtonVariant, string> = {
  // Acción principal con el degradado de la línea (bg-action); el navy queda para texto y estructura.
  primary: 'bg-action shadow-elev-1 hover:brightness-110',
  secondary: 'border border-line bg-surface text-fg shadow-elev-1 hover:bg-surface-2',
  outline: 'border border-line-strong text-fg hover:border-brand hover:bg-brand-soft',
  ghost: 'text-fg-muted hover:bg-surface-2 hover:text-fg',
  danger: 'border border-danger text-danger hover:bg-danger hover:text-white',
  link: 'text-highlight hover:underline underline-offset-4',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-space-md text-label-md',
  md: 'h-11 px-space-md text-label-md',
  lg: 'h-12 px-space-lg text-title-md',
};

const LINK_SIZES: Record<ButtonSize, string> = {
  sm: 'text-label-md',
  md: 'text-title-md',
  lg: 'text-title-lg',
};

/**
 * Botón del sistema sobre <button> o <a>. Los iconos van dentro como <ui-icon>.
 *   <a uiButton routerLink="/personaliza"><ui-icon name="tune" />Armar mi kit</a>
 *   <button uiButton variant="outline" size="sm">Cancelar</button>
 */
@Directive({
  selector: 'button[uiButton], a[uiButton]',
  host: { '[class]': 'classes()' },
})
export class UiButton {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly block = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() => {
    const v = this.variant();
    const size = v === 'link' ? LINK_SIZES[this.size()] : SIZES[this.size()];
    return `${BASE} ${VARIANTS[v]} ${size}${this.block() ? ' w-full' : ''}`;
  });
}

/**
 * Botón cuadrado de 44 px solo con icono (carrito, notificaciones, menú). Requiere aria-label.
 *   <a uiIconButton aria-label="Carrito" routerLink="/carrito"><ui-icon name="shopping_bag" /></a>
 */
@Directive({
  selector: 'button[uiIconButton], a[uiIconButton]',
  host: { '[class]': 'classes()' },
})
export class UiIconButton {
  readonly variant = input<'solid' | 'ghost'>('solid');

  protected readonly classes = computed(
    () =>
      'relative inline-flex size-11 shrink-0 items-center justify-center rounded-md cursor-pointer transition-colors duration-150 ' +
      (this.variant() === 'solid'
        ? 'bg-surface text-fg-muted hover:bg-surface-2 hover:text-fg'
        : 'text-fg-muted hover:bg-surface-2 hover:text-fg'),
  );
}
