import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type MarcaLogo = 'start' | 'startiot' | 'startai' | 'edifica' | 'driveflow';

/**
 * Logos de las marcas de Start. `claro` = para fondo oscuro. Start IoT y Start AI usan el logo original de Start
 * (public/marcas/start, extraído del logo oficial; en Start AI solo cambia la palabra). Edifica usa su logo oficial.
 */
@Component({
  selector: 'sio-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (marca()) {
      @case ('edifica') {
        <img [src]="claro() ? '/marcas/edifica/edifica-logo-oscuro.svg' : '/marcas/edifica/edifica-logo.svg'" alt="Edifica" class="block h-full w-auto" />
      }
      @case ('driveflow') {
        <svg viewBox="0 0 372 80" class="block h-full w-auto" role="img" aria-label="DriveFlow">
          <text x="0" y="58" class="df-marca" [class.oscuro]="!claro()">DRIVE<tspan class="df-acento">FLOW</tspan></text>
          <path d="M326 22 L346 40 L326 58 M342 22 L362 40 L342 58" class="df-flechas" />
        </svg>
      }
      @default {
        <!-- Logo original de Start (estrella abierta cian→morado); en Start AI cambia solo la palabra -->
        <img [src]="'/marcas/start/' + (marca() === 'startai' ? 'start-ai' : 'start-iot') + (claro() ? '-claro' : '') + '.png'" [alt]="nombre()" class="block h-full w-auto" />
      }
    }
  `,
  styles: `
    :host { display: inline-block; height: 2.5rem; }
    .palabra { font-family: 'IBM Plex Sans', var(--font-sans); font-size: 38px; font-weight: 700; letter-spacing: -1px; fill: var(--x-tinta); }
    .palabra.oscuro { fill: var(--x-grafito); }
    .estrella { fill: var(--x-reactor); }
    .estrella.startiot { fill: var(--x-iot); } .estrella.startai { fill: var(--x-ai); }
    .sufijo { font-weight: 500; } .sufijo.startiot { fill: var(--x-iot-2); } .sufijo.startai { fill: var(--x-ai); }
    .df-marca { font-family: 'IBM Plex Sans', var(--font-sans); font-size: 52px; font-weight: 700; font-style: italic; letter-spacing: -2px; fill: var(--x-tinta); }
    .df-marca.oscuro { fill: var(--x-grafito); }
    .df-acento { fill: var(--x-df); }
    .df-flechas { fill: none; stroke: var(--x-df-2); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
  `,
})
export class LogoMarca {
  readonly marca = input<MarcaLogo>('start');
  readonly claro = input(true);
  protected nombre(): string {
    return { start: 'Start', startiot: 'Start IoT', startai: 'Start AI', edifica: 'Edifica', driveflow: 'DriveFlow' }[this.marca()];
  }
}
