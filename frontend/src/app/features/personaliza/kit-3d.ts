import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { CopPipe, UiIcon } from '../../shared/ui';
import { Equipo, anclaDe, cld } from './configurador.data';
import { TarjetaKit } from './kit-foto';

type Puntos = Record<string, Record<string, [number, number, number]>>;

/**
 * Visor 3D del configurador: el vehículo (frontend/public/3d/<modelo>.glb, hecho con tools/modelos3d/generar.py)
 * gira 360° con el dedo o el mouse y hace zoom. Cada equipo es un punto en el lugar exacto donde se instala; al
 * tocarlo se elige y la cámara se acerca a ese punto. <model-viewer> se descarga solo en el navegador.
 */
@Component({
  selector: 'sio-kit-3d',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CopPipe, UiIcon],
  template: `
    <div class="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-[var(--sys-bg-sunken)] shadow-elev-2 lg:aspect-auto lg:h-[max(360px,calc(100svh-17rem))]">
      <model-viewer
        class="block size-full"
        [attr.src]="'/3d/' + modelo() + '.glb'"
        [attr.alt]="alt()"
        camera-controls
        [attr.auto-rotate]="tocado() ? null : ''"
        auto-rotate-delay="2500"
        rotation-per-second="10deg"
        interaction-prompt="none"
        shadow-intensity="1"
        exposure="1"
        tone-mapping="aces"
        shadow-softness="0.9"
        environment-image="neutral"
        [attr.camera-target]="objetivo()"
        [attr.camera-orbit]="orbita()"
        min-camera-orbit="auto 20deg auto"
        max-camera-orbit="auto 88deg auto"
        interpolation-decay="120"
        touch-action="pan-y"
        (pointerdown)="tocado.set(true)"
      >
        @for (n of nodos(); track n.t.equipo.slug; let i = $index) {
          <button
            type="button"
            [attr.slot]="'hotspot-' + n.t.equipo.slug"
            [attr.data-position]="n.pos"
            data-visibility-attribute="visible"
            class="hotspot"
            [class.elegido]="n.t.seleccionado"
            [attr.aria-pressed]="n.t.seleccionado"
            [attr.aria-label]="(n.t.seleccionado ? 'Quitar ' : 'Elegir ') + n.t.equipo.nombre"
            (click)="tocar(n.t.equipo, n.pos)"
          >
            <span class="punto" aria-hidden="true">{{ i + 1 }}</span>
            <span class="etiqueta placa-clara max-lg:hidden">
              <img [src]="cld(n.t.equipo.imagen, 120)" alt="" />
              <span class="min-w-0">
                <span class="block truncate font-semibold">{{ n.t.equipo.nombre }}</span>
                <span class="tnum block text-fg-muted">{{ n.t.equipo.precio | cop }}</span>
              </span>
            </span>
          </button>
        }
      </model-viewer>
      @if (credito()) {
        <p class="pointer-events-none absolute right-2 bottom-1 max-w-[60%] truncate text-right text-[10px] text-fg-subtle">Modelo 3D: {{ credito() }}</p>
      }
      <p class="pointer-events-none absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[var(--sys-scrim)] px-space-sm py-1 text-label-sm text-white">
        <ui-icon name="360" [size]="16" />Gira con el dedo o el mouse · acerca con la rueda
      </p>
      @if (gpsInfo(); as g) {
        @if (g.total > 1) {
          <button type="button" class="absolute top-2 left-2 flex h-9 cursor-pointer items-center gap-1 rounded-full bg-surface px-space-sm text-label-md font-semibold text-fg shadow-elev-2" (click)="cambiarGps.emit()">
            <ui-icon name="sync" [size]="16" />Otro GPS ({{ g.n }} de {{ g.total }})
          </button>
        }
      }
    </div>
  `,
  styles: `
    model-viewer { --poster-color: transparent; }
    .hotspot { display: flex; align-items: center; gap: 6px; padding: 0; border: 0; background: none; cursor: pointer; transform: translate(-14px, -14px); }
    .hotspot:not([data-visible]) { opacity: .35; }
    /* Solo se nombran los elegidos y el que está bajo el cursor: menos ruido (Hick). */
    .etiqueta { display: none !important; }
    .hotspot.elegido .etiqueta, .hotspot:hover .etiqueta, .hotspot:focus-visible .etiqueta { display: flex !important; }
    .punto {
      display: grid; place-items: center; width: 28px; height: 28px; border-radius: 9999px; font: 700 12px/1 var(--brand-font, sans-serif);
      background: var(--p-white); color: var(--p-slate-950);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-slate-950) 75%, transparent), var(--elev-2);
    }
    .hotspot.elegido .punto { background: var(--brand-accent); color: var(--p-white); box-shadow: 0 0 0 3px var(--p-white), 0 0 0 6px color-mix(in srgb, var(--p-slate-950) 70%, transparent); animation: latido 1.6s ease-out infinite; }
    .etiqueta {
      display: flex; align-items: center; gap: 6px; max-width: 170px; padding: 4px 10px 4px 4px; border-radius: 12px; text-align: left;
      background: var(--sys-bg-surface); color: var(--sys-text-primary); font-size: 12px; line-height: 1.2; box-shadow: var(--elev-2);
    }
    .etiqueta img { width: 30px; height: 30px; border-radius: 9999px; object-fit: contain; background: var(--sys-bg-surface-2); }
    .hotspot.elegido .etiqueta { box-shadow: 0 0 0 2px var(--brand-accent), var(--elev-2); }
    @keyframes latido { 50% { transform: scale(1.12); } }
    @media (prefers-reduced-motion: reduce) { .hotspot.elegido .punto { animation: none; } }
  `,
})
export class SioKit3d {
  readonly modelo = input.required<string>();
  readonly alt = input('');
  readonly tarjetas = input<TarjetaKit[]>([]);
  readonly gpsInfo = input<{ n: number; total: number } | null>(null);
  readonly elegir = output<Equipo>();
  readonly cambiarGps = output<void>();

  protected readonly cld = cld;
  /** El usuario ya movió el modelo: deja de girar solo. */
  protected readonly tocado = signal(false);
  protected readonly objetivo = signal<string | null>(null);
  protected readonly orbita = signal<string | null>(null);

  /** Créditos de los modelos (licencia CC BY: autor visible). */
  private readonly creditos = toSignal(
    inject(HttpClient).get<Record<string, { nombre: string; autor: string; licencia: string }>>('/3d/creditos.json').pipe(catchError(() => of({}))),
    { initialValue: {} as Record<string, { nombre: string; autor: string; licencia: string }> },
  );
  protected readonly credito = computed(() => {
    const c = this.creditos() as Record<string, { nombre: string; autor: string; licencia: string }>;
    const base = this.modelo() === 'flotas' ? 'camion' : this.modelo();
    return [c[base], c[base + '_remolque']].filter(Boolean).map((x) => x!.nombre + ' · ' + x!.autor + ' · ' + x!.licencia).join(' — ');
  });

  private readonly puntos = toSignal(inject(HttpClient).get<Puntos>('/3d/puntos.json').pipe(catchError(() => of({} as Puntos))), {
    initialValue: {} as Puntos,
  });

  /** Cada equipo en su punto; si dos comparten punto, el segundo se separa un poco para que ambos se puedan tocar. */
  protected readonly nodos = computed(() => {
    const p = this.puntos()[this.modelo()] ?? {};
    const usados = new Map<string, number>();
    return this.tarjetas().map((t) => {
      const ancla = anclaDe(t.equipo);
      const base = p[ancla] ?? p['gps'] ?? [0, 1, 0];
      const k = usados.get(ancla) ?? 0;
      usados.set(ancla, k + 1);
      return { t, pos: `${base[0]}m ${base[1] + k * 0.12}m ${base[2]}m` };
    });
  });

  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    if (browser) import('@google/model-viewer');
    // Al cambiar de vehículo, la cámara vuelve a la vista general.
    effect(() => {
      this.modelo();
      this.objetivo.set(null);
      // Vista de tres cuartos por delante (el frente del modelo mira a +X).
      this.orbita.set('55deg 70deg auto');
    });
  }

  /** Elige el equipo y acerca la cámara a donde se instala. */
  protected tocar(e: Equipo, pos: string): void {
    this.tocado.set(true);
    this.objetivo.set(pos);
    this.orbita.set('auto auto 85%');
    this.elegir.emit(e);
  }
}
