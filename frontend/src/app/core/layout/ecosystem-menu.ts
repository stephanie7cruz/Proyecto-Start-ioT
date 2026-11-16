import { ChangeDetectionStrategy, Component, ElementRef, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAV_GRUPOS } from '../brand/brands';
import { UiIcon } from '../../shared/ui';

type Grupo = (typeof NAV_GRUPOS)[number];

/**
 * Menú desplegable de un grupo del nav (Seguridad electrónica, Software e IA, Finanzas y movilidad).
 * El nav es el mismo en todo el portal; cada grupo y cada opción toman el color de su línea con data-brand.
 * Se abre con clic o teclado y se cierra con Esc, clic fuera o al elegir.
 */
@Component({
  selector: 'app-nav-grupo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiIcon],
  template: `
    @let g = grupo();
    <button
      type="button"
      [attr.data-brand]="g.marca"
      class="relative inline-flex h-16 cursor-pointer items-center gap-1 bg-transparent px-space-sm text-label-md font-medium whitespace-nowrap text-fg-muted transition-colors hover:text-fg xl:px-space-md"
      [class.text-fg]="open()"
      aria-haspopup="true"
      [attr.aria-controls]="'menu-' + g.id"
      [attr.aria-expanded]="open()"
      (click)="open.set(!open())"
    >
      <span class="size-2 rounded-full bg-brand-gradient" aria-hidden="true"></span>
      {{ g.label }}
      <ui-icon name="expand_more" [size]="16" class="transition-transform" [class.rotate-180]="open()" />
      <span class="absolute inset-x-space-sm bottom-0 h-0.5 rounded-full bg-brand-gradient transition-opacity xl:inset-x-space-md" [class.opacity-0]="!open()" aria-hidden="true"></span>
    </button>

    @if (open()) {
      <div
        [id]="'menu-' + g.id"
        [attr.data-brand]="g.marca"
        class="absolute top-full left-0 z-50 w-[22rem] overflow-hidden rounded-lg border border-line bg-raised shadow-elev-3"
      >
        <div class="h-1 bg-brand-gradient" aria-hidden="true"></div>
        <ul class="flex flex-col gap-0.5 p-space-sm">
          @for (o of g.opciones; track o.label) {
            <li [attr.data-brand]="o.marca" class="bg-transparent">
              <a
                [routerLink]="o.link"
                [fragment]="o.fragment"
                (click)="open.set(false)"
                class="flex items-center gap-space-sm rounded-md p-space-sm transition-colors hover:bg-brand-soft"
              >
                <span class="grid size-9 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-text">
                  <ui-icon [name]="o.icon" [size]="20" />
                </span>
                <span class="flex min-w-0 flex-col">
                  <span class="text-title-md text-fg">{{ o.label }}</span>
                  <span class="text-body-sm text-fg-muted">{{ o.descripcion }}</span>
                </span>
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
export class NavGrupo {
  private readonly el = inject(ElementRef<HTMLElement>);
  readonly grupo = input.required<Grupo>();
  protected readonly open = signal(false);

  protected clickFuera(e: MouseEvent): void {
    if (this.open() && !this.el.nativeElement.contains(e.target as Node)) this.open.set(false);
  }
}
