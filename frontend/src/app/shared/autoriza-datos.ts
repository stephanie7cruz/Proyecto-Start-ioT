import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

/** Casilla de autorización de datos de todos los formularios. Nunca se entrega premarcada. */
@Component({
  selector: 'app-autoriza-datos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <label class="flex min-h-11 cursor-pointer items-center gap-space-sm py-space-xs text-body-sm text-fg-muted">
      <input type="checkbox" [formControl]="control()" class="size-6 shrink-0 cursor-pointer" aria-label="Autorizo el tratamiento de mis datos según la política de privacidad" />
      <span>Autorizo el tratamiento de mis datos según la <a href="/legal/privacidad" class="inline-flex min-h-11 items-center underline">política de privacidad</a>.</span>
    </label>
  `,
})
export class AutorizaDatos {
  readonly control = input.required<FormControl<boolean>>();
}
