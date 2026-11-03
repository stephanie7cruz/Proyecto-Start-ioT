import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { UiIconButton } from './button';
import { UiIcon } from './icon';

/**
 * Panel lateral sobre <dialog> nativo: foco atrapado, Esc cierra, el foco vuelve al botón que lo abrió.
 * Se cierra también al tocar el fondo y bloquea el scroll de la página mientras está abierto.
 *   <ui-drawer [(open)]="menu" title="Menú" side="left">…</ui-drawer>
 */
@Component({
  selector: 'ui-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIcon, UiIconButton],
  template: `
    <dialog
      #dlg
      [attr.aria-label]="title()"
      (close)="onClosed()"
      (click)="onBackdrop($event)"
      class="m-0 h-dvh max-h-dvh w-[min(22rem,88vw)] max-w-none overflow-hidden border-line bg-surface p-0 text-fg shadow-elev-3 backdrop:bg-scrim"
      [class]="side() === 'left' ? 'mr-auto border-r' : 'ml-auto border-l'"
    >
      <div class="flex h-full flex-col">
        <div class="flex h-16 shrink-0 items-center justify-between gap-space-sm border-b border-line px-space-md">
          <ng-content select="[drawer-header]" />
          <button uiIconButton variant="ghost" type="button" aria-label="Cerrar" (click)="open.set(false)">
            <ui-icon name="close" />
          </button>
        </div>
        <div class="min-h-0 flex-1 overflow-y-auto p-space-md"><ng-content /></div>
        <ng-content select="[drawer-footer]" />
      </div>
    </dialog>
  `,
})
export class UiDrawer {
  private readonly doc = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  readonly open = model(false);
  readonly title = input.required<string>();
  readonly side = input<'left' | 'right'>('left');

  constructor() {
    effect(() => {
      const dlg = this.dialog().nativeElement;
      if (typeof dlg.showModal !== 'function') return; // SSR
      if (this.open() && !dlg.open) {
        dlg.showModal();
        this.doc.documentElement.style.overflow = 'hidden';
      } else if (!this.open() && dlg.open) {
        dlg.close();
      }
    });
  }

  protected onClosed(): void {
    this.doc.documentElement.style.overflow = '';
    this.open.set(false);
  }

  /** Clic en el fondo: el evento llega al propio <dialog>, no a su contenido. */
  protected onBackdrop(e: MouseEvent): void {
    if (e.target === this.dialog().nativeElement) this.open.set(false);
  }
}
