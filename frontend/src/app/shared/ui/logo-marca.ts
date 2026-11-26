import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type MarcaLogo = 'start' | 'startiot' | 'startai' | 'edifica' | 'driveflow';

/**
 * Logos de las marcas. `claro` = para fondo oscuro.
 * La estrella de Start está redibujada en vector a partir del logo oficial (punta, barrido largo y dos patas abiertas),
 * en color sólido: Start (paraguas) en tinta/blanco, Start IoT en violeta, Start AI en cobalto (paleta legacy).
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
        <svg [attr.viewBox]="caja()" class="block h-full w-auto" role="img" [attr.aria-label]="nombre()" [class]="'start ' + marca()" [class.claro]="claro()">
          <g class="estrella" [class.gruesa]="compacto()">
            <path d="M180 3 L218 131 L194 131 L180 88 L166 131 L142 131 Z" />
            @if (compacto()) {
              <path d="M2 151 L440 151 L300 179 L78 180 L247 319 L230 259 L256 259 L289 384 Z" />
            } @else {
              <path d="M2 151 L672 151 L300 179 L78 180 L247 319 L230 259 L256 259 L289 384 Z" />
            }
            <path d="M104 261 L124 276 L112 318 L146 293 L164 307 L69 384 Z" />
          </g>
          @if (compacto()) {
            <text x="480" y="270" class="palabra grande" [attr.textLength]="sufijo() ? 1060 : 640" lengthAdjust="spacing">START@if (sufijo(); as s) {<tspan class="sufijo">{{ " " + s }}</tspan>}</text>
          } @else {
            <text x="176" y="244" class="palabra" [attr.textLength]="sufijo() ? 604 : 390" lengthAdjust="spacing">START@if (sufijo(); as s) {<tspan class="sufijo">{{ " " + s }}</tspan>}</text>
          }
        </svg>
      }
    }
  `,
  styles: `
    :host { display: inline-block; height: 2.5rem; }
    .palabra { font-family: 'IBM Plex Sans', var(--font-sans); font-size: 70px; font-weight: 700; fill: var(--x-grafito); }
    .palabra.grande { font-size: 200px; }
    .claro .palabra { fill: var(--x-tinta); }
    /* El color de la estrella va en --c: así el contorno de la versión compacta es del mismo color que el relleno. */
    .estrella { --c: var(--x-grafito); fill: var(--c); }
    .claro .estrella { --c: var(--x-tinta); }
    .startiot .estrella { --c: var(--x-iot); } .startiot .sufijo { fill: var(--x-iot); }
    .startai .estrella { --c: var(--x-ai); } .startai .sufijo { fill: var(--x-ai); }
    .claro.startiot .estrella { --c: var(--x-iot-claro); } .claro.startiot .sufijo { fill: var(--x-iot-claro); }
    .claro.startai .estrella { --c: var(--x-ai-claro); } .claro.startai .sufijo { fill: var(--x-ai-claro); }
    /* En tamaños pequeños (navbar, footer) las patas finas se pierden: un contorno del mismo color las engrosa sin cambiar la forma. */
    .estrella.gruesa { stroke: var(--c); stroke-width: 16; stroke-linejoin: round; }
    .df-marca { font-family: 'IBM Plex Sans', var(--font-sans); font-size: 52px; font-weight: 700; font-style: italic; letter-spacing: -2px; fill: var(--x-tinta); }
    .df-marca.oscuro { fill: var(--x-grafito); }
    .df-acento { fill: var(--x-df); }
    .df-flechas { fill: none; stroke: var(--x-df-2); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
  `,
})
export class LogoMarca {
  readonly marca = input<MarcaLogo>('start');
  readonly claro = input(true);
  /** Estrella con barrido corto y palabra grande: para tamaños pequeños (navbar, footer). */
  readonly compacto = input(false);
  protected readonly sufijo = computed(() => ({ startiot: 'IOT', startai: 'AI' })[this.marca() as 'startiot' | 'startai'] ?? '');
  protected readonly caja = computed(() =>
    this.compacto() ? `-12 -12 ${this.sufijo() ? 1574 : 1154} 412` : this.sufijo() ? '0 0 784 388' : '0 0 676 388',
  );
  protected nombre(): string {
    return { start: 'Start', startiot: 'Start IoT', startai: 'Start AI', edifica: 'Edifica', driveflow: 'DriveFlow' }[this.marca()];
  }
}
