import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Equipo, Punto, cld, nombreVisible } from './configurador.data';

export interface TarjetaKit {
  equipo: Equipo;
  /** Dónde va el equipo sobre la foto (%). */
  punto: Punto | undefined;
  seleccionado: boolean;
  /** Es el rastreador del kit. */
  gps: boolean;
}

/**
 * Visor de foto (espacios y personas): la foto real y un punto donde va cada equipo; el que se está viendo en el
 * panel se resalta con su nombre. IOT-KIT-02: los nodos con curvas a los lados se fueron al panel (repetían la
 * lista y tapaban la foto), igual que en el visor 3D.
 */
@Component({
  selector: 'sio-kit-foto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative size-full overflow-hidden bg-surface-2">
      <img [src]="cld(imagen(), 1280)" [alt]="alt()" [style.object-position]="pos()" [attr.fetchpriority]="prioridad() ? 'high' : null" class="absolute inset-0 size-full object-cover" />
      @for (t of tarjetas(); track t.equipo.slug) {
        @if (t.punto; as p) {
          <button
            type="button"
            class="punto absolute -translate-x-1/2 -translate-y-1/2"
            [class.elegido]="t.seleccionado"
            [class.activo]="t.equipo.slug === activo()"
            [style.left.%]="p.left"
            [style.top.%]="p.top"
            [attr.aria-label]="'Ver ' + nombre(t.equipo.nombre)"
            (click)="ver.emit(t.equipo)"
          >
            @if (t.equipo.slug === activo()) {
              <span class="etiqueta" animate.enter="entra">{{ nombre(t.equipo.nombre) }}</span>
            }
          </button>
        }
      }
      @if (credito()) {
        <span class="absolute right-2 bottom-1.5 rounded bg-black/45 px-1.5 text-[10px] text-white/90">{{ credito() }}</span>
      }
    </div>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .punto {
      width: 18px; height: 18px; padding: 0; border: 0; border-radius: 9999px; cursor: pointer; background: var(--p-white);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-slate-950) 70%, transparent), var(--elev-2);
      transition: width .22s ease-out, height .22s ease-out, background-color .22s ease-out;
    }
    .punto::before { content: ''; position: absolute; inset: -13px; border-radius: 9999px; } /* área de toque de 44 px */
    .punto.elegido { background: var(--brand-accent); box-shadow: 0 0 0 3px var(--p-white), 0 0 0 5px color-mix(in srgb, var(--p-slate-950) 60%, transparent); }
    /* Encima de los demás puntos: su etiqueta no puede quedar cruzada por otro (QE, observación 2 de IOT-KIT-02). */
    .punto.activo { z-index: 5; width: 24px; height: 24px; animation: latido 1.6s ease-out infinite; }
    .etiqueta {
      position: absolute; bottom: calc(100% + 10px); left: 50%; transform: translateX(-50%); max-width: 14rem; overflow: hidden; text-overflow: ellipsis;
      padding: .3rem .65rem; border-radius: .5rem; background: var(--color-surface); color: var(--color-fg); box-shadow: var(--elev-2);
      font-size: .8125rem; font-weight: 600; white-space: nowrap; pointer-events: none;
    }
    .entra { animation: entra .24s cubic-bezier(.16, 1, .3, 1); }
    @keyframes entra { from { opacity: 0; transform: translateX(-50%) translateY(4px) scale(.96); } }
    @keyframes latido { 0% { box-shadow: 0 0 0 3px var(--p-white), 0 0 0 0 color-mix(in srgb, var(--brand-accent) 70%, transparent); } 100% { box-shadow: 0 0 0 3px var(--p-white), 0 0 0 16px transparent; } }
    @media (prefers-reduced-motion: reduce) { .punto { transition: none; } .punto.activo, .entra { animation: none; } }
  `,
})
export class SioKitFoto {
  readonly imagen = input.required<string>();
  readonly alt = input('');
  readonly pos = input('50% 50%');
  readonly credito = input('');
  readonly tarjetas = input<TarjetaKit[]>([]);
  readonly prioridad = input(false);
  /** Equipo que se está viendo en el panel: su punto se resalta. */
  readonly activo = input<string | null>(null);
  readonly ver = output<Equipo>();

  protected readonly cld = cld;
  protected readonly nombre = nombreVisible;
}
