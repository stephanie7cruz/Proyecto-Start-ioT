import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { CopPipe, UiIcon } from '../../shared/ui';
import { Coord, Equipo, cld } from './configurador.data';

export interface TarjetaKit {
  equipo: Equipo;
  coord: Coord | undefined;
  seleccionado: boolean;
  /** La tarjeta del rastreador lleva el botón ⟳ para cambiarlo. */
  gps: boolean;
}

/**
 * La foto del legacy con las tarjetas de producto encima de sus círculos (desde lg).
 * En pantallas chicas la foto va arriba y las tarjetas en una fila deslizable debajo.
 * Tocar la tarjeta la selecciona; ⌄ muestra la descripción; ⟳ cambia el rastreador.
 */
@Component({
  selector: 'sio-kit-foto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, CopPipe, UiIcon],
  template: `
    <div class="relative">
      @if (imagen(); as img) {
        <div class="relative aspect-[700/292] w-full overflow-hidden rounded-lg bg-white shadow-elev-2">
          <img [src]="cld(img, 1400)" [attr.fetchpriority]="prioridad() ? 'high' : null" [alt]="alt()" class="absolute inset-0 size-full object-contain" />
        </div>
      }

      <ul
        [class]="
          imagen()
            ? 'mt-space-md flex snap-x gap-space-sm overflow-x-auto pb-2 [scrollbar-width:thin] lg:pointer-events-none lg:absolute lg:inset-0 lg:mt-0 lg:block lg:overflow-visible lg:p-0'
            : 'grid grid-cols-2 gap-space-md rounded-lg bg-[color-mix(in_srgb,var(--color-brand),black_45%)] p-space-lg shadow-elev-2 sm:grid-cols-3 lg:grid-cols-5'
        "
        [attr.aria-label]="interactivo() ? 'Equipos para tu kit' : null"
      >
        @for (t of tarjetas(); track t.equipo.slug; let i = $index) {
          @let abierta = desc() === t.equipo.slug;
          <li
            [class]="imagen() ? 'static w-40 shrink-0 snap-start lg:pointer-events-auto lg:absolute lg:w-[15%]' : 'static'"
            [style.top.%]="t.coord?.top ?? 2 + (i % 2) * 50"
            [style.left.%]="t.coord?.left ?? 2 + i * 16"
          >
            <div
              class="group relative flex h-full flex-col rounded-md border p-2 shadow-elev-1 transition-all duration-300"
              [class]="
                t.seleccionado
                  ? 'kit-sel border-transparent bg-gradient-to-br from-brand to-[color-mix(in_srgb,var(--color-brand),black_35%)] text-on-brand shadow-elev-3'
                  : 'border-line bg-surface text-fg hover:-translate-y-0.5 hover:shadow-elev-3'
              "
            >
              @if (interactivo()) {
                <button
                  type="button"
                  class="absolute inset-0 z-0 cursor-pointer rounded-md focus-visible:ring-4 focus-visible:ring-focus focus-visible:outline-none"
                  [attr.aria-pressed]="t.seleccionado"
                  [attr.aria-label]="(t.seleccionado ? 'Quitar ' : 'Elegir ') + t.equipo.nombre"
                  (click)="elegir.emit(t.equipo)"
                ></button>
              }
              @if (t.seleccionado) {
                <ui-icon name="workspace_premium" filled [size]="30" class="pointer-events-none absolute -top-2 -right-2 z-10 text-[#d4af37] drop-shadow" />
              }

              @if (abierta) {
                <div class="pointer-events-none relative z-0 flex min-h-32 flex-col gap-1 text-left">
                  <p class="text-label-md font-semibold">{{ t.equipo.nombre }}</p>
                  <p class="text-body-sm opacity-85">{{ t.equipo.descripcion }}</p>
                  <p class="text-label-sm opacity-70">{{ t.equipo.specs.join(' · ') }}</p>
                </div>
              } @else {
                <div class="pointer-events-none relative z-0 grid aspect-[4/3] place-items-center rounded-sm bg-white p-1">
                  <img [ngSrc]="cld(t.equipo.imagen, 240)" width="120" height="90" [alt]="t.equipo.nombre" class="max-h-full w-auto object-contain" />
                </div>
                <p class="pointer-events-none relative z-0 mt-1 truncate text-center text-label-md font-semibold">{{ t.equipo.nombre }}</p>
                <p class="tnum pointer-events-none relative z-0 text-center text-label-sm opacity-80">{{ t.equipo.precio | cop }}</p>
              }

              @if (interactivo()) {
                <div class="relative z-10 mt-1 flex justify-center gap-space-sm">
                  @if (t.gps && cambiable()) {
                    <button type="button" class="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-black/10" title="Cambiar GPS" aria-label="Cambiar GPS" (click)="cambiarGps.emit()">
                      <ui-icon name="sync" [size]="18" />
                    </button>
                  }
                  <button
                    type="button"
                    class="grid size-7 cursor-pointer place-items-center rounded-full hover:bg-black/10"
                    [attr.aria-label]="(abierta ? 'Ocultar' : 'Ver') + ' descripción de ' + t.equipo.nombre"
                    [attr.aria-expanded]="abierta"
                    (click)="desc.set(abierta ? null : t.equipo.slug)"
                  >
                    <ui-icon [name]="abierta ? 'expand_less' : 'expand_more'" [size]="20" />
                  </button>
                </div>
              }
            </div>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .kit-sel { animation: salto 0.45s ease; }
    @keyframes salto { 30% { transform: translateY(-10px) scale(1.04); } 60% { transform: translateY(0) scale(1); } }
    @media (prefers-reduced-motion: reduce) { .kit-sel { animation: none; } }
  `,
})
export class SioKitFoto {
  /** Sin foto (casa, oficina): las tarjetas van en una cuadrícula sobre un panel de la marca. */
  readonly imagen = input<string | undefined>();
  readonly alt = input('');
  readonly tarjetas = input<TarjetaKit[]>([]);
  readonly interactivo = input(true);
  readonly cambiable = input(true);
  readonly prioridad = input(false);
  readonly elegir = output<Equipo>();
  readonly cambiarGps = output<void>();

  protected readonly cld = cld;
  protected readonly desc = signal<string | null>(null);
}
