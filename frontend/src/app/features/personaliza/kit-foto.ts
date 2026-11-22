import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CopPipe, UiIcon } from '../../shared/ui';
import { Equipo, Punto, cld } from './configurador.data';

export interface TarjetaKit {
  equipo: Equipo;
  /** Dónde va el equipo sobre la foto (%). */
  punto: Punto | undefined;
  seleccionado: boolean;
  /** La pieza del rastreador lleva el botón ⟳ para cambiarlo. */
  gps: boolean;
}

/** Lienzo 16:9 en unidades SVG: 160 × 90 (1 % de ancho = 1,6; 1 % de alto = 0,9). */
const W = 160;
const H = 90;
/** Columnas de nodos (% del ancho) a cada lado de la foto. */
const IZQ = 11;
const DER = 89;

/**
 * Lienzo del configurador: la foto real con un nodo por equipo a los lados, unido con una curva a su punto en
 * la escena. Elegir un nodo dibuja la curva (CSS, sin GSAP: responde a la acción y respeta reduced-motion).
 * Escritorio: nodos sobre la foto. Móvil: puntos numerados sobre la foto y la lista debajo.
 */
@Component({
  selector: 'sio-kit-foto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopPipe, UiIcon],
  template: `
    <!-- Tope de alto: la herramienta completa cabe en una pantalla (lienzo + segmentos + kit). -->
    <div class="lienzo relative mx-auto aspect-video w-full overflow-hidden rounded-[16px] bg-surface-2 shadow-elev-2 lg:max-w-[calc((100svh-24rem)*16/9)]">
      <img [src]="cld(imagen(), 1280)" [alt]="alt()" [style.object-position]="pos()" [attr.fetchpriority]="prioridad() ? 'high' : null" class="absolute inset-0 size-full object-cover" />
      <!-- Velo lateral: los nodos se leen sobre cualquier foto -->
      <div class="velo pointer-events-none absolute inset-0 max-lg:hidden" aria-hidden="true"></div>

      <svg class="pointer-events-none absolute inset-0 size-full" [attr.viewBox]="'0 0 ' + w + ' ' + h" preserveAspectRatio="none" aria-hidden="true">
        @for (n of nodos(); track n.t.equipo.slug) {
          @if (n.curva) {
            <path class="halo max-lg:hidden" [attr.d]="n.curva" />
            <path class="hilo max-lg:hidden" [attr.d]="n.curva" />
            <path class="trazo max-lg:hidden" [class.activo]="n.t.seleccionado" [attr.d]="n.curva" pathLength="1" />
          }
        }
      </svg>
      @for (n of nodos(); track n.t.equipo.slug; let i = $index) {
        @if (n.t.punto; as p) {
          <span class="punto pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full max-lg:hidden" [class.activo]="n.t.seleccionado" [style.left.%]="p.left" [style.top.%]="p.top" aria-hidden="true"></span>
          <!-- Móvil: el punto es el botón, numerado como la lista -->
          @if (interactivo()) {
            <button
              type="button"
              class="absolute grid size-9 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-label-md font-bold shadow-elev-2 lg:hidden"
              [class]="n.t.seleccionado ? 'bg-action text-white' : 'border-2 border-white bg-black/55 text-white'"
              [style.left.%]="p.left"
              [style.top.%]="p.top"
              [attr.aria-pressed]="n.t.seleccionado"
              [attr.aria-label]="(n.t.seleccionado ? 'Quitar ' : 'Elegir ') + n.t.equipo.nombre"
              (click)="elegir.emit(n.t.equipo)"
            >{{ i + 1 }}</button>
          }
        }
      }

      <!-- Escritorio: nodos -->
      <ul class="absolute inset-0 max-lg:hidden" [attr.aria-label]="interactivo() ? 'Equipos para tu kit' : null">
        @for (n of nodos(); track n.t.equipo.slug) {
          <li class="placa-clara absolute w-[19%] max-w-[190px] -translate-x-1/2 -translate-y-1/2" [style.left.%]="n.x" [style.top.%]="n.y">
            <div class="nodo relative flex items-center gap-2 rounded-[14px] bg-surface p-1.5 pr-2.5 text-fg shadow-elev-2" [class.elegido]="n.t.seleccionado">
              @if (interactivo()) {
                <button
                  type="button"
                  class="absolute inset-0 z-10 cursor-pointer rounded-[14px] focus-visible:ring-4 focus-visible:ring-focus focus-visible:outline-none"
                  [attr.aria-pressed]="n.t.seleccionado"
                  [attr.aria-label]="(n.t.seleccionado ? 'Quitar ' : 'Elegir ') + n.t.equipo.nombre"
                  (click)="elegir.emit(n.t.equipo)"
                ></button>
              }
              <span class="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-2">
                @if (!n.t.equipo.imagen) {
                  <ui-icon [name]="icono(n.t.equipo.categoria)" [size]="26" class="text-brand-text" />
                } @else {
                  <img [src]="cld(n.t.equipo.imagen, 160)" alt="" class="size-10 object-contain mix-blend-multiply" />
                }
              </span>
              <span class="min-w-0">
                <span class="line-clamp-2 block text-[12px] leading-tight font-semibold">{{ n.t.equipo.nombre }}</span>
                <span class="tnum block text-[12px] text-fg-muted">{{ n.t.equipo.precio | cop }}</span>
              </span>
              @if (n.t.seleccionado) {
                <span class="marca absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-action text-white shadow-elev-1" aria-hidden="true"><ui-icon name="check" [size]="16" /></span>
              }
              @if (interactivo() && n.t.gps && (gpsInfo()?.total ?? 0) > 1) {
                <button
                  type="button"
                  class="absolute -bottom-3 left-1/2 z-20 flex h-6 -translate-x-1/2 cursor-pointer items-center gap-0.5 rounded-full bg-surface px-2 text-[11px] font-semibold whitespace-nowrap text-fg shadow-elev-1 hover:bg-surface-2"
                  [attr.aria-label]="'Cambiar GPS, ' + gpsInfo()!.n + ' de ' + gpsInfo()!.total"
                  (click)="cambiarGps.emit()"
                ><ui-icon name="sync" [size]="14" />Otro GPS</button>
              }
            </div>
          </li>
        }
      </ul>

      @if (credito()) {
        <span class="absolute right-2 bottom-1.5 rounded bg-black/45 px-1.5 text-[10px] text-white/90">{{ credito() }}</span>
      }
    </div>

    <!-- Móvil: lista de equipos -->
    @if (interactivo()) {
      <ul class="mt-space-sm flex flex-col divide-y divide-line rounded-lg border border-line bg-surface lg:hidden" aria-label="Lista de equipos">
        @for (n of nodos(); track n.t.equipo.slug; let i = $index) {
          <li class="flex items-center gap-space-sm p-space-sm">
            <button type="button" class="flex min-w-0 flex-1 cursor-pointer items-center gap-space-sm text-left" (click)="ficha.emit(n.t.equipo)">
              <span class="tnum grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-label-sm font-bold text-fg">{{ i + 1 }}</span>
              <img [src]="cld(n.t.equipo.imagen, 120)" width="44" height="44" alt="" class="size-11 shrink-0 rounded-sm bg-surface-2 object-contain p-0.5" />
              <span class="flex min-w-0 flex-col">
                <span class="truncate text-label-md font-semibold text-fg">{{ n.t.equipo.nombre }}</span>
                <span class="tnum text-body-sm text-fg-muted">{{ n.t.equipo.precio | cop }}</span>
              </span>
            </button>
            @if (n.t.gps && (gpsInfo()?.total ?? 0) > 1) {
              <button type="button" class="grid size-10 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-surface-2" aria-label="Cambiar GPS" (click)="cambiarGps.emit()"><ui-icon name="sync" [size]="20" /></button>
            }
            <button
              type="button"
              class="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2"
              [class]="n.t.seleccionado ? 'border-transparent bg-action text-white' : 'border-line-strong text-fg-subtle'"
              [attr.aria-pressed]="n.t.seleccionado"
              [attr.aria-label]="(n.t.seleccionado ? 'Quitar ' : 'Elegir ') + n.t.equipo.nombre + ' (lista)'"
              (click)="elegir.emit(n.t.equipo)"
            ><ui-icon [name]="n.t.seleccionado ? 'check' : 'add'" [size]="22" /></button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .velo { background: linear-gradient(90deg, color-mix(in srgb, var(--p-slate-950) 45%, transparent), transparent 26%, transparent 74%, color-mix(in srgb, var(--p-slate-950) 45%, transparent)); }
    .halo { fill: none; stroke: color-mix(in srgb, var(--p-slate-950) 55%, transparent); stroke-width: 1.1; stroke-linecap: round; }
    .hilo { fill: none; stroke: var(--p-white); stroke-width: .45; stroke-dasharray: .9 .9; }
    .trazo { fill: none; stroke: var(--brand-accent); stroke-width: .85; stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset .6s cubic-bezier(.16, 1, .3, 1); }
    .trazo.activo { stroke-dashoffset: 0; }
    .punto { width: 14px; height: 14px; background: var(--p-white); box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-slate-950) 70%, transparent); }
    .punto.activo { width: 16px; height: 16px; background: var(--brand-accent); animation: latido 1.6s ease-out infinite; }
    @keyframes latido { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--brand-accent) 70%, transparent); } 100% { box-shadow: 0 0 0 16px transparent; } }
    .nodo { transition: transform .2s ease, box-shadow .2s ease; }
    .nodo:hover { transform: translateY(-2px); }
    .nodo.elegido { box-shadow: 0 0 0 3px var(--brand-accent), var(--elev-3); }
    @media (prefers-reduced-motion: reduce) { .trazo { transition: none; } .punto.activo { animation: none; } .nodo { transition: none; } }
  `,
})
export class SioKitFoto {
  readonly imagen = input.required<string>();
  readonly alt = input('');
  readonly pos = input('50% 50%');
  readonly credito = input('');
  readonly tarjetas = input<TarjetaKit[]>([]);
  readonly interactivo = input(true);
  readonly prioridad = input(false);
  /** Posición del GPS mostrado entre los disponibles (para el botón ⟳). */
  readonly gpsInfo = input<{ n: number; total: number } | null>(null);
  readonly elegir = output<Equipo>();
  readonly cambiarGps = output<void>();
  readonly ficha = output<Equipo>();

  protected readonly cld = cld;
  protected readonly w = W;
  protected readonly h = H;

  protected icono(categoria: string): string {
    return { ACCESO: 'key', CERRADURA: 'lock', TELEPORTERO: 'doorbell', CAMARA: 'videocam', SENSOR: 'sensors', ALARMA: 'notifications_active' }[categoria] ?? 'devices';
  }

  /** Nodos alternados izquierda/derecha, repartidos en alto; la curva va del borde del nodo a su punto. */
  protected readonly nodos = computed(() => {
    const t = this.tarjetas();
    const porLado = Math.ceil(t.length / 2);
    return t.map((tarjeta, i) => {
      const izq = i % 2 === 0;
      const x = izq ? IZQ : DER;
      const y = ((Math.floor(i / 2) + 1) / (porLado + 1)) * 100;
      const p = tarjeta.punto;
      let curva = '';
      if (p) {
        // El nodo mide ~17 % de ancho: la curva sale de su borde interior.
        const x0 = (x + (izq ? 9.5 : -9.5)) * (W / 100);
        const y0 = y * (H / 100);
        const x1 = p.left * (W / 100);
        const y1 = p.top * (H / 100);
        const medio = (x0 + x1) / 2;
        curva = `M ${x0} ${y0} C ${medio} ${y0}, ${medio} ${y1}, ${x1} ${y1}`;
      }
      return { t: tarjeta, x, y, curva };
    });
  });
}
