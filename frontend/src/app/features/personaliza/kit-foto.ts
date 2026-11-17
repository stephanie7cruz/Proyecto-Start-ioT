import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CopPipe, UiIcon } from '../../shared/ui';
import { Coord, Equipo, cld } from './configurador.data';

export interface TarjetaKit {
  equipo: Equipo;
  coord: Coord | undefined;
  seleccionado: boolean;
  /** La pieza del rastreador lleva el botón ⟳ para cambiarlo. */
  gps: boolean;
}

/**
 * Escenario del configurador (docs/DISENO_FRONT.md §4.5): la foto del activo con las piezas encima.
 * Escritorio: pieza 168×208, blanca, radius 8, miniatura sobre surface-2, nombre 15 px 600, acciones "i" y ⟳ (GPS);
 * elegida: degradado de la marca, texto blanco, salto de 300 ms y medalla. Móvil: puntos numerados de 44 px
 * sobre la foto y debajo la lista de piezas con miniatura, nombre, precio y check.
 */
@Component({
  selector: 'sio-kit-foto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, CopPipe, UiIcon],
  template: `
    @let img = imagen();
    <div class="relative">
      @if (img) {
        <div class="placa-clara relative mx-auto aspect-[700/292] max-h-[500px] w-full max-w-[1200px] overflow-hidden rounded-[12px] bg-white shadow-[0_4px_8px_rgb(0_0_0/0.2)]">
          <img [src]="cld(img, 1400)" [attr.fetchpriority]="prioridad() ? 'high' : null" [alt]="alt()" class="absolute inset-0 size-full object-contain" />
          <!-- Móvil: puntos numerados en las mismas posiciones -->
          @if (interactivo()) {
            @for (t of tarjetas(); track t.equipo.slug; let i = $index) {
              <button
                type="button"
                class="absolute z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-label-md font-bold shadow-elev-2 lg:hidden"
                [class]="t.seleccionado ? 'bg-action text-white' : 'border-2 border-brand bg-white text-brand-text'"
                [style.top.%]="(t.coord?.top ?? 0) + 20"
                [style.left.%]="(t.coord?.left ?? 0) + 7"
                [attr.aria-label]="i + 1 + '. Ver ficha de ' + t.equipo.nombre"
                (click)="ficha.emit(t.equipo)"
              >{{ i + 1 }}</button>
            }
          }
        </div>
      }

      <!-- Anclas (escritorio): línea cian de marca desde la pieza al punto de instalación. Solo escenas con 'punto'. -->
      @if (img && anclas().length) {
        <svg class="pointer-events-none absolute inset-0 mx-auto hidden h-full w-full max-w-[1200px] lg:block" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          @for (a of anclas(); track $index) {
            <line [attr.x1]="a.x1" [attr.y1]="a.y1" [attr.x2]="a.x2" [attr.y2]="a.y2" class="ancla-linea" [class.ancla-activa]="a.activa" vector-effect="non-scaling-stroke" />
          }
        </svg>
        @for (a of anclas(); track $index) {
          <span class="ancla-punto pointer-events-none absolute hidden -translate-x-1/2 -translate-y-1/2 rounded-full lg:block" [class.ancla-activa]="a.activa" [style.left.%]="a.x2" [style.top.%]="a.y2" aria-hidden="true"></span>
        }
      }

      <!-- Escritorio: piezas sobre la foto (sin foto: cuadrícula) -->
      <ul
        [class]="img ? 'placa-clara pointer-events-none absolute inset-0 mx-auto hidden max-w-[1200px] lg:block' : 'grid grid-cols-2 gap-space-md sm:grid-cols-3 lg:grid-cols-5'"
        [attr.aria-label]="interactivo() ? 'Equipos para tu kit' : null"
      >
        @for (t of tarjetas(); track t.equipo.slug) {
          <li
            [class]="img ? 'pointer-events-auto absolute w-[14%] max-w-[168px]' : ''"
            [style.top.%]="img ? (t.coord?.top ?? 0) : null"
            [style.left.%]="img ? (t.coord?.left ?? 0) : null"
          >
            <div
              class="pieza relative flex aspect-[168/208] w-full flex-col rounded-[8px] p-2 shadow-elev-1 transition-transform duration-300"
              [class.hover:scale-105]="interactivo()"
              [class]="t.seleccionado ? 'elegida bg-action text-white shadow-elev-3' : 'border border-line bg-white text-fg'"
            >
              @if (interactivo()) {
                <button
                  type="button"
                  class="absolute inset-0 z-0 cursor-pointer rounded-[8px] focus-visible:ring-4 focus-visible:ring-focus focus-visible:outline-none"
                  [attr.aria-pressed]="t.seleccionado"
                  [attr.aria-label]="(t.seleccionado ? 'Quitar ' : 'Elegir ') + t.equipo.nombre"
                  (click)="elegir.emit(t.equipo)"
                ></button>
              }
              @if (t.seleccionado) {
                <ui-icon name="workspace_premium" filled [size]="32" class="pointer-events-none absolute -top-3 -right-3 z-10 text-warning drop-shadow" />
              }
              <div class="pointer-events-none relative min-h-0 flex-1 overflow-hidden rounded-[6px] bg-surface-2 p-1">
                <img [ngSrc]="cld(t.equipo.imagen, 240)" width="120" height="120" [alt]="t.equipo.nombre" class="size-full object-contain mix-blend-multiply" />
              </div>
              @if (interactivo() && t.gps && !algunaElegida()) {
                <span class="pointer-events-none absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-highlight px-2 py-0.5 text-label-sm font-bold whitespace-nowrap text-white shadow-elev-1">Empieza aquí</span>
              }
              <p class="pointer-events-none relative mt-1 line-clamp-2 text-center text-[15px] leading-tight font-semibold">{{ t.equipo.nombre }}</p>
              <p class="tnum pointer-events-none relative text-center text-label-md" [class]="t.seleccionado ? 'text-white/90' : 'text-fg-muted'">{{ t.equipo.precio | cop }}</p>
              @if (interactivo()) {
                <div class="relative z-10 mt-1 flex justify-center gap-space-sm">
                  <button
                    type="button"
                    class="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-black/10"
                    [attr.aria-label]="'Ver ficha de ' + t.equipo.nombre"
                    (click)="ficha.emit(t.equipo)"
                  ><ui-icon name="info" [size]="18" /></button>
                  @if (t.gps && (gpsInfo()?.total ?? 0) > 1) {
                    <button
                      type="button"
                      class="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-black/10"
                      [title]="'Cambiar GPS (' + gpsInfo()!.n + ' de ' + gpsInfo()!.total + ')'"
                      [attr.aria-label]="'Cambiar GPS, ' + gpsInfo()!.n + ' de ' + gpsInfo()!.total"
                      (click)="cambiarGps.emit()"
                    ><ui-icon name="sync" [size]="18" /></button>
                  }
                </div>
              }
            </div>
          </li>
        }
      </ul>

      <!-- Móvil: lista de piezas -->
      @if (img && interactivo()) {
        <ul class="mt-space-md flex flex-col divide-y divide-line rounded-lg border border-line bg-surface lg:hidden" aria-label="Lista de equipos">
          @for (t of tarjetas(); track t.equipo.slug; let i = $index) {
            <li class="flex items-center gap-space-sm p-space-sm">
              <button type="button" class="flex min-w-0 flex-1 cursor-pointer items-center gap-space-sm text-left" (click)="ficha.emit(t.equipo)">
                <span class="tnum grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-label-sm font-bold text-fg">{{ i + 1 }}</span>
                <img [ngSrc]="cld(t.equipo.imagen, 120)" width="48" height="48" alt="" class="size-12 shrink-0 rounded-sm bg-surface-2 object-contain p-0.5" />
                <span class="flex min-w-0 flex-col">
                  <span class="truncate text-label-md font-semibold text-fg">{{ t.equipo.nombre }}</span>
                  <span class="tnum text-body-sm text-fg-muted">{{ t.equipo.precio | cop }}</span>
                </span>
              </button>
              @if (t.gps && (gpsInfo()?.total ?? 0) > 1) {
                <button type="button" class="grid size-10 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-surface-2" aria-label="Cambiar GPS" (click)="cambiarGps.emit()">
                  <ui-icon name="sync" [size]="20" />
                </button>
              }
              <button
                type="button"
                class="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2"
                [class]="t.seleccionado ? 'border-transparent bg-action text-white' : 'border-line-strong text-fg-subtle'"
                [attr.aria-pressed]="t.seleccionado"
                [attr.aria-label]="(t.seleccionado ? 'Quitar ' : 'Elegir ') + t.equipo.nombre + ' (lista)'"
                (click)="elegir.emit(t.equipo)"
              ><ui-icon [name]="t.seleccionado ? 'check' : 'add'" [size]="22" /></button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .ancla-linea { stroke: var(--brand-accent, var(--brand-primary)); stroke-width: 2.5; stroke-dasharray: 6 5; opacity: .9; }
    .ancla-linea.ancla-activa { stroke: var(--brand-highlight); stroke-dasharray: none; stroke-width: 3; }
    .ancla-punto { width: 18px; height: 18px; background: var(--brand-accent, var(--brand-primary)); box-shadow: 0 0 0 5px color-mix(in srgb, var(--brand-accent, var(--brand-primary)) 30%, transparent), var(--elev-1); }
    .ancla-punto.ancla-activa { background: var(--brand-highlight); box-shadow: 0 0 0 6px color-mix(in srgb, var(--brand-highlight) 30%, transparent), var(--elev-1); }
    .elegida { animation: salto 300ms ease; }
    @keyframes salto { 40% { transform: translateY(-10px); } }
    @media (prefers-reduced-motion: reduce) { .elegida { animation: none; } .pieza { transition: none; } }
  `,
})
export class SioKitFoto {
  /** Sin foto (casa, oficina): las piezas van en una cuadrícula. */
  readonly imagen = input<string | undefined>();
  readonly alt = input('');
  readonly tarjetas = input<TarjetaKit[]>([]);
  readonly interactivo = input(true);
  readonly prioridad = input(false);
  /** Posición del GPS mostrado entre los disponibles (para el botón ⟳). */
  readonly gpsInfo = input<{ n: number; total: number } | null>(null);
  readonly elegir = output<Equipo>();
  readonly cambiarGps = output<void>();
  readonly ficha = output<Equipo>();

  protected readonly cld = cld;
  protected readonly algunaElegida = computed(() => this.tarjetas().some((t) => t.seleccionado));
  /**
   * Líneas de las piezas con punto de instalación. La pieza mide 14 % del ancho y ~41 % del alto del escenario
   * (168×208 sobre 1200×500): la línea sale del borde de la pieza que mira hacia el punto, a media altura.
   */
  protected readonly anclas = computed(() =>
    this.tarjetas()
      .filter((t) => t.coord?.punto)
      .map((t) => {
        const c = t.coord!;
        const derecha = c.punto!.left > c.left;
        return { x1: derecha ? c.left + 14 : c.left, y1: c.top + 20, x2: c.punto!.left, y2: c.punto!.top, activa: t.seleccionado };
      }),
  );
}
