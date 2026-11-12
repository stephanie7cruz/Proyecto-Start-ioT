import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export type EstadoPunto = 'listo' | 'cotizar' | 'alerta';

export interface PuntoEscena {
  id: string;
  /** Posición en % del lienzo 800×400. */
  x: number;
  y: number;
  n: number;
  titulo: string;
  estado: EstadoPunto;
}

/**
 * Ilustración propia de cada espacio (vehículo o inmueble) con los puntos de instalación encima.
 * SVG plano con los tokens de la marca: se adapta a claro/oscuro y no depende de imágenes externas.
 */
@Component({
  selector: 'sio-escena',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; }
    .b { fill: var(--color-surface); stroke: var(--color-fg); stroke-width: 3; stroke-linejoin: round; }
    .v { fill: color-mix(in srgb, var(--color-highlight) 16%, var(--color-surface)); stroke: var(--color-fg); stroke-width: 2.5; stroke-linejoin: round; }
    .a { fill: var(--color-brand); stroke: var(--color-fg); stroke-width: 3; stroke-linejoin: round; }
    .h { fill: var(--color-highlight); }
    .k { fill: var(--color-fg); }
    .r { fill: var(--color-surface-2); }
    .l { fill: none; stroke: var(--color-fg); stroke-width: 2; stroke-linecap: round; opacity: 0.45; }
    .t { fill: none; stroke: var(--color-fg); stroke-linecap: round; }
    .s { fill: var(--color-fg); opacity: 0.07; }
    .p { fill: color-mix(in srgb, var(--color-success) 22%, var(--color-surface)); stroke: var(--color-fg); stroke-width: 2; }
  `,
  template: `
    <div class="relative aspect-[2/1] w-full">
      <svg viewBox="0 0 800 400" class="absolute inset-0 size-full" role="img" [attr.aria-label]="alt()">
        @switch (tipo()) {
          @case ('carro') {
            <ellipse class="s" cx="410" cy="342" rx="340" ry="14" />
            <path class="b" d="M92 300 L90 238 Q91 214 118 208 L222 196 L292 140 Q306 128 330 128 L522 128 Q546 128 562 142 L628 196 L700 208 Q726 214 728 240 L730 300 L672 300 A58 58 0 0 0 556 300 L276 300 A58 58 0 0 0 160 300 Z" />
            <path class="v" d="M246 200 L300 150 Q308 144 320 144 L400 144 L400 200 Z" />
            <path class="v" d="M416 144 L520 144 Q536 144 546 154 L590 200 L416 200 Z" />
            <path class="l" d="M408 144 V292 M560 206 V276 M440 222 H462 M588 222 H606 M330 120 H520 M92 268 H158 M674 268 H730" />
            <path class="h" d="M702 222 L726 226 L727 242 L704 240 Z" />
            <rect class="a" x="90" y="224" width="12" height="22" rx="3" />
            <circle class="k" cx="218" cy="300" r="46" /><circle class="r" cx="218" cy="300" r="22" /><circle class="k" cx="218" cy="300" r="6" />
            <circle class="k" cx="614" cy="300" r="46" /><circle class="r" cx="614" cy="300" r="22" /><circle class="k" cx="614" cy="300" r="6" />
          }
          @case ('moto') {
            <ellipse class="s" cx="420" cy="356" rx="300" ry="12" />
            <path class="t" stroke-width="10" d="M232 300 L372 270" />
            <path class="t" stroke-width="9" d="M600 300 L548 160" />
            <path class="t" stroke-width="7" d="M536 160 L574 146" />
            <path class="b" d="M296 292 L424 302 L422 316 L292 306 Z" />
            <rect class="b" x="340" y="228" width="120" height="70" rx="12" />
            <path class="l" d="M364 244 V284 M388 244 V284 M412 244 V284 M436 244 V284" />
            <path class="b" d="M200 190 L262 196 L252 214 L212 208 Z" />
            <path class="b" d="M250 214 Q240 200 262 196 L360 196 Q380 170 420 166 L500 164 Q530 164 540 180 L548 200 Q520 214 490 216 L430 232 L300 230 Z" />
            <path class="a" d="M262 196 L360 196 Q350 208 330 210 L270 212 Q252 210 262 196 Z" />
            <path class="l" d="M300 230 L360 270 M556 238 Q600 222 644 242" />
            <circle class="h" cx="566" cy="184" r="13" />
            <circle class="k" cx="232" cy="300" r="62" /><circle class="r" cx="232" cy="300" r="44" /><circle class="l" cx="232" cy="300" r="20" /><circle class="k" cx="232" cy="300" r="8" />
            <circle class="k" cx="600" cy="300" r="62" /><circle class="r" cx="600" cy="300" r="44" /><circle class="l" cx="600" cy="300" r="20" /><circle class="k" cx="600" cy="300" r="8" />
          }
          @case ('camion') {
            <ellipse class="s" cx="410" cy="344" rx="350" ry="12" />
            <rect class="b" x="70" y="96" width="470" height="182" rx="8" />
            <rect class="a" x="70" y="234" width="470" height="12" />
            <path class="l" d="M70 122 H540" />
            <rect class="k" x="70" y="278" width="666" height="16" rx="4" />
            <path class="b" d="M556 294 L556 150 Q556 128 578 128 L652 128 Q672 128 684 146 L730 222 Q736 232 736 246 L736 294 Z" />
            <path class="v" d="M574 146 L648 146 Q660 146 668 158 L704 220 L574 220 Z" />
            <path class="l" d="M640 228 V286 M600 236 H620" />
            <rect class="h" x="720" y="248" width="16" height="14" rx="3" />
            <circle class="k" cx="170" cy="304" r="38" /><circle class="r" cx="170" cy="304" r="17" />
            <circle class="k" cx="276" cy="304" r="38" /><circle class="r" cx="276" cy="304" r="17" />
            <circle class="k" cx="660" cy="304" r="38" /><circle class="r" cx="660" cy="304" r="17" />
          }
          @case ('carga') {
            <ellipse class="s" cx="400" cy="346" rx="370" ry="12" />
            <rect class="b" x="40" y="96" width="540" height="176" rx="6" />
            <path class="l" [attr.d]="costillas" />
            <rect class="k" x="40" y="272" width="580" height="14" rx="3" />
            <path class="b" d="M606 296 L606 168 Q606 146 628 146 L690 146 Q708 146 718 162 L752 226 Q758 236 758 250 L758 296 Z" />
            <path class="v" d="M622 162 L688 162 Q698 162 704 172 L732 222 L622 222 Z" />
            <rect class="a" x="606" y="236" width="152" height="10" />
            <rect class="h" x="744" y="254" width="14" height="12" rx="3" />
            <circle class="k" cx="112" cy="306" r="32" /><circle class="r" cx="112" cy="306" r="14" />
            <circle class="k" cx="190" cy="306" r="32" /><circle class="r" cx="190" cy="306" r="14" />
            <circle class="k" cx="646" cy="306" r="32" /><circle class="r" cx="646" cy="306" r="14" />
            <circle class="k" cx="722" cy="306" r="32" /><circle class="r" cx="722" cy="306" r="14" />
          }
          @case ('flotas') {
            <ellipse class="s" cx="440" cy="342" rx="330" ry="12" />
            <path class="b" opacity="0.35" transform="translate(-70 -46)" [attr.d]="van" />
            <path class="b" opacity="0.6" transform="translate(-35 -23)" [attr.d]="van" />
            <path class="b" [attr.d]="van" />
            <rect class="v" x="170" y="132" width="370" height="60" rx="6" />
            <path class="v" d="M560 132 Q584 132 600 150 L672 212 L560 212 Z" />
            <path class="l" d="M293 132 V192 M416 132 V192 M430 204 V290 M150 130 V290" />
            <rect class="a" x="131" y="234" width="49" height="8" /><rect class="a" x="280" y="234" width="310" height="8" /><rect class="a" x="690" y="234" width="48" height="8" />
            <rect class="h" x="722" y="238" width="16" height="12" rx="3" />
            <circle class="k" cx="230" cy="300" r="40" /><circle class="r" cx="230" cy="300" r="18" />
            <circle class="k" cx="640" cy="300" r="40" /><circle class="r" cx="640" cy="300" r="18" />
          }
          @case ('casa') {
            <path class="t" stroke-width="3" d="M50 362 H750" opacity="0.3" />
            <rect class="b" x="520" y="92" width="36" height="70" />
            <rect class="b" x="190" y="174" width="420" height="186" />
            <path class="a" d="M156 184 L400 62 L644 184 Z" />
            <rect class="b" x="362" y="248" width="76" height="112" rx="4" />
            <rect class="v" x="374" y="260" width="52" height="40" rx="3" />
            <circle class="k" cx="426" cy="314" r="4" />
            <circle class="h" cx="400" cy="234" r="6" />
            <rect class="v" x="226" y="212" width="100" height="86" rx="4" /><path class="l" d="M276 212 V298 M226 255 H326" />
            <rect class="v" x="474" y="212" width="100" height="86" rx="4" /><path class="l" d="M524 212 V298 M474 255 H574" />
            <ellipse class="p" cx="226" cy="352" rx="44" ry="16" /><ellipse class="p" cx="574" cy="352" rx="44" ry="16" />
          }
          @case ('negocio') {
            <path class="t" stroke-width="3" d="M50 362 H750" opacity="0.3" />
            <rect class="b" x="110" y="90" width="580" height="270" />
            <rect class="a" x="290" y="108" width="220" height="38" rx="6" />
            <path class="a" d="M126 166 L674 166 L694 206 L106 206 Z" />
            <path class="t" stroke-width="2" opacity="0.5" [attr.d]="toldo" />
            <rect class="v" x="140" y="224" width="200" height="136" /><path class="l" d="M140 290 H340 M240 224 V360" />
            <rect class="v" x="460" y="224" width="200" height="136" /><path class="l" d="M460 290 H660 M560 224 V360" />
            <rect class="v" x="364" y="224" width="72" height="136" />
            <path class="t" stroke-width="4" d="M424 276 V308" />
          }
        }
      </svg>

      @for (p of puntos(); track p.id) {
        @let activo = p.id === activoId();
        @if (soloVer()) {
          <span
            class="absolute z-10 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand text-label-md font-bold text-on-brand shadow-elev-2 sm:size-10"
            [style.left.%]="p.x"
            [style.top.%]="p.y"
            aria-hidden="true"
          >{{ p.n }}</span>
        } @else {
        <button
          type="button"
          class="absolute z-10 grid size-9 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-label-md font-bold shadow-elev-2 transition-transform duration-150 hover:scale-110 sm:size-10"
          [class]="
            p.estado === 'listo'
              ? 'bg-brand text-on-brand'
              : p.estado === 'alerta'
                ? 'bg-warning text-white'
                : 'border-2 border-dashed border-brand-text bg-surface text-brand-text'
          "
          [class.ring-4]="activo"
          [class.ring-focus]="activo"
          [class.scale-110]="activo"
          [style.left.%]="p.x"
          [style.top.%]="p.y"
          [attr.aria-label]="p.n + '. ' + p.titulo"
          [attr.aria-pressed]="activo"
          (click)="elegir.emit(p.id)"
        >
          {{ p.n }}
          @if (activo) {
            <span class="pointer-events-none absolute inset-0 animate-ping rounded-full border-2 border-brand opacity-40 motion-reduce:hidden"></span>
          }
        </button>
        }
        @if (etiquetas() && activo) {
          <span
            class="pointer-events-none absolute z-0 hidden -translate-y-1/2 whitespace-nowrap rounded-full border border-line bg-surface/95 px-2 py-0.5 text-label-sm text-fg shadow-elev-1 md:block"
            [style.top.%]="p.y"
            [style.left.%]="p.x < 60 ? p.x + 3.5 : null"
            [style.right.%]="p.x >= 60 ? 100 - p.x + 3.5 : null"
          >{{ p.titulo }}</span>
        }
      }
    </div>
  `,
})
export class SioEscena {
  readonly tipo = input.required<string>();
  readonly alt = input('');
  readonly puntos = input<PuntoEscena[]>([]);
  readonly activoId = input<string | null>(null);
  readonly etiquetas = input(true);
  /** Puntos decorativos (sin botones), para usar la escena dentro de un enlace. */
  readonly soloVer = input(false);
  readonly elegir = output<string>();

  protected readonly costillas = Array.from({ length: 14 }, (_, i) => `M${76 + i * 36} 112 V256`).join(' ');
  protected readonly toldo = Array.from({ length: 9 }, (_, i) => `M${170 + i * 60} 166 L${166 + i * 62} 206`).join(' ');
  protected readonly van =
    'M130 300 L130 140 Q130 112 158 112 L560 112 Q594 112 616 138 L706 214 Q736 222 738 248 L740 300 L690 300 A50 50 0 0 0 590 300 L280 300 A50 50 0 0 0 180 300 Z';
}
