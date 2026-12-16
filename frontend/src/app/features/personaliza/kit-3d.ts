import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, PLATFORM_ID, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { UiIcon } from '../../shared/ui';
import { Equipo, anclaDe, nombreVisible } from './configurador.data';
import { TarjetaKit } from './kit-foto';

type Puntos = Record<string, Record<string, [number, number, number]>>;
type Credito = { nombre: string; autor: string; licencia: string };

/** Escenario 360° de cada modelo (frontend/public/3d/ambientes, Poly Haven CC0): da fondo, luz y reflejos reales. */
const AMBIENTES: Record<string, string> = {
  carro: 'urban_street_01', moto: 'urban_street_01', camion: 'urban_street_01', flotas: 'urban_street_01',
  carga: 'cloudy_cliffside_road', casa: 'residential_garden', finca: 'citrus_orchard_road', perro: 'citrus_orchard_road',
  edificio: 'pretville_street', persona: 'pretville_street', apartamento: 'lebombo',
};

/**
 * Visor 3D del configurador: el modelo en su escenario 360° y un punto donde se instala cada equipo.
 *
 * IOT-KIT-02 (Cristian, 15 dic 2026): el modelo ya no gira solo (auto-rotate a 8°/s mareaba y movía los puntos
 * mientras se intentaba tocarlos); lo gira quien lo arrastra, con una pista que se va al primer toque. Las tarjetas
 * y flechas que flotaban sobre el modelo se fueron al panel: repetían la lista y tapaban el vehículo. Aquí queda lo
 * que solo el visor puede decir, dónde va el equipo, con el activo resaltado y su nombre.
 */
@Component({
  selector: 'sio-kit-3d',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [UiIcon],
  template: `
    <div class="relative size-full overflow-hidden bg-[var(--sys-bg-sunken)]">
      <model-viewer
        #visor
        class="absolute inset-0 block size-full"
        [attr.src]="'/3d/' + modelo() + '.glb'"
        [attr.alt]="alt()"
        [attr.skybox-image]="ambiente()"
        [attr.environment-image]="ambiente()"
        [attr.skybox-height]="modelo() === 'apartamento' ? null : altoSuelo()"
        camera-controls
        interaction-prompt="none"
        shadow-intensity="1.2"
        shadow-softness="0.8"
        tone-mapping="aces"
        exposure="1"
        [attr.camera-target]="objetivo()"
        [attr.camera-orbit]="orbita()"
        min-camera-orbit="auto 25deg auto"
        max-camera-orbit="auto 86deg auto"
        interpolation-decay="140"
        touch-action="pan-y"
        (pointerdown)="tocado.set(true)"
        (camera-change)="ubicarEtiqueta()"
        (progress)="avance.set($any($event).detail.totalProgress)"
      >
        <!-- Los puntos se crean cuando ya se conocen sus posiciones: el visor no relee data-position después. -->
        @if (listo()) {
          @for (t of tarjetas(); track t.equipo.slug + modelo()) {
            <button
              type="button"
              [attr.slot]="'hotspot-' + t.equipo.slug"
              [attr.data-position]="posicion(t.equipo)"
              data-visibility-attribute="visible"
              class="punto"
              [class.elegido]="t.seleccionado"
              [class.activo]="t.equipo.slug === activo()"
              [attr.aria-label]="'Ver ' + nombre(t.equipo.nombre)"
              (click)="ver.emit(t.equipo)"
            ></button>
          }
        }
      </model-viewer>

      <!-- La etiqueta va fuera del visor: model-viewer apila cada punto por distancia a la cámara (z-index propio
           de su contenedor), así que dentro del punto otro más cercano la cruzaba (QE, observación 2 de IOT-KIT-02). -->
      @if (etiqueta(); as e) {
        <span class="etiqueta" animate.enter="entra" [style.left.px]="e.x" [style.top.px]="e.y">{{ e.texto }}</span>
      }

      @if (avance() < 1) {
        <div class="carga-3d" role="status" aria-live="polite">
          <span>Cargando el modelo 3D… {{ (avance() * 100).toFixed(0) }}%</span>
          <span class="barra-3d"><span [style.width.%]="avance() * 100"></span></span>
        </div>
      } @else if (!tocado()) {
        <p class="pista" animate.leave="sale"><ui-icon name="360" [size]="16" />Arrastra para girar</p>
      }
      @if (credito()) {
        <p class="pointer-events-none absolute right-2 bottom-1 max-w-[60%] truncate text-right text-[9px] text-white/60">Modelo 3D: {{ credito() }} · Ambiente: Poly Haven</p>
      }
    </div>
  `,
  styles: `
    :host { display: block; height: 100%; }
    model-viewer { --poster-color: transparent; }
    model-viewer::part(default-progress-bar) { display: none; }
    .carga-3d { position: absolute; left: 50%; bottom: 1rem; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: .4rem; padding: .6rem 1rem; border-radius: .75rem; background: var(--color-surface); box-shadow: var(--x-sombra-2); font-size: .875rem; color: var(--color-fg); }
    .barra-3d { display: block; width: 12rem; height: .3rem; border-radius: 999px; background: var(--color-line); overflow: hidden; }
    .barra-3d span { display: block; height: 100%; background: var(--x-iot); transition: width .2s; }
    .pista { pointer-events: none; position: absolute; left: 50%; bottom: 1rem; transform: translateX(-50%); display: flex; align-items: center; gap: .25rem; padding: .3rem .75rem; border-radius: 999px; background: var(--sys-scrim); color: var(--p-white); font-size: .8125rem; white-space: nowrap; }
    .punto {
      position: relative; width: 16px; height: 16px; padding: 0; border: 0; border-radius: 9999px; cursor: pointer; background: var(--p-white);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-slate-950) 70%, transparent), var(--elev-2);
      transition: width .22s ease-out, height .22s ease-out, background-color .22s ease-out;
    }
    .punto::before { content: ''; position: absolute; inset: -14px; border-radius: 9999px; } /* área de toque de 44 px */
    .punto:not([data-visible]) { opacity: .45; }
    .punto.elegido { background: var(--brand-accent); box-shadow: 0 0 0 3px var(--p-white), 0 0 0 5px color-mix(in srgb, var(--p-slate-950) 60%, transparent); }
    .punto.activo { width: 22px; height: 22px; animation: latido 1.6s ease-out infinite; }
    .etiqueta {
      position: absolute; z-index: 5; transform: translate(-50%, calc(-100% - 18px)); max-width: 14rem; overflow: hidden; text-overflow: ellipsis;
      padding: .3rem .65rem; border-radius: .5rem; background: var(--color-surface); color: var(--color-fg); box-shadow: var(--elev-2);
      font-size: .8125rem; font-weight: 600; white-space: nowrap; pointer-events: none;
    }
    .entra { animation: entra .24s cubic-bezier(.16, 1, .3, 1); }
    .sale { animation: sale .2s ease-in forwards; }
    @keyframes entra { from { opacity: 0; transform: translate(-50%, calc(-100% - 14px)) scale(.96); } }
    @keyframes sale { to { opacity: 0; } }
    @keyframes latido { 0% { box-shadow: 0 0 0 3px var(--p-white), 0 0 0 0 color-mix(in srgb, var(--brand-accent) 70%, transparent); } 100% { box-shadow: 0 0 0 3px var(--p-white), 0 0 0 16px transparent; } }
    @media (prefers-reduced-motion: reduce) { .punto { transition: none; } .punto.activo, .entra, .sale { animation: none; } }
  `,
})
export class SioKit3d {
  readonly modelo = input.required<string>();
  readonly alt = input('');
  readonly tarjetas = input<TarjetaKit[]>([]);
  /** Equipo que se está viendo en el panel: su punto se resalta y la cámara se acerca a él. */
  readonly activo = input<string | null>(null);
  readonly ver = output<Equipo>();

  protected readonly nombre = nombreVisible;
  protected readonly tocado = signal(false);
  /** Progreso de carga del modelo y su ambiente (0 a 1), del evento progress de model-viewer. */
  protected readonly avance = signal(0);
  protected readonly objetivo = signal<string | null>(null);
  protected readonly orbita = signal<string | null>(null);
  protected readonly etiqueta = signal<{ x: number; y: number; texto: string } | null>(null);
  private readonly visor = viewChild<ElementRef<HTMLElement & { queryHotspot?(n: string): { canvasPosition: { x: number; y: number } } | null }>>('visor');

  private readonly http = inject(HttpClient);
  private readonly puntos = toSignal(this.http.get<Puntos>('/3d/puntos.json').pipe(catchError(() => of({} as Puntos))), { initialValue: {} as Puntos });
  private readonly creditos = toSignal(this.http.get<Record<string, Credito>>('/3d/creditos.json').pipe(catchError(() => of({}))), {
    initialValue: {} as Record<string, Credito>,
  });

  protected readonly listo = computed(() => !!this.puntos()[this.modelo()]);
  protected readonly ambiente = computed(() => '/3d/ambientes/' + (AMBIENTES[this.modelo()] ?? 'urban_street_01') + '.hdr');
  /** Altura de proyección del suelo del escenario: más alta en edificios para que el piso no se deforme. */
  protected readonly altoSuelo = computed(() => (['casa', 'finca', 'edificio', 'carga'].includes(this.modelo()) ? '12m' : '3m'));
  protected readonly credito = computed(() => {
    const c = this.creditos() as Record<string, Credito>;
    const base = this.modelo() === 'flotas' ? 'camion' : this.modelo();
    return [c[base], c[base + '_remolque']].filter(Boolean).map((x) => x!.nombre + ' · ' + x!.autor + ' · ' + x!.licencia).join(' — ');
  });

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) import('@google/model-viewer');
    // Al cambiar de modelo, la cámara vuelve a la vista de tres cuartos por delante (el frente mira a +X).
    effect(() => {
      this.modelo();
      this.objetivo.set(null);
      this.orbita.set('55deg 72deg auto');
    });
    // Al ver un equipo, la cámara se acerca a donde se instala (sin girar el modelo por su cuenta).
    effect(() => {
      const slug = this.activo();
      const t = this.tarjetas().find((x) => x.equipo.slug === slug);
      if (!t || !this.listo()) return;
      this.objetivo.set(this.posicion(t.equipo));
      this.orbita.set('auto auto 80%');
    });
    // Sin equipo activo no hay etiqueta; con uno, se ubica cuando el punto ya existe en el visor.
    effect(() => {
      this.activo();
      this.tarjetas();
      if (this.listo()) requestAnimationFrame(() => this.ubicarEtiqueta());
      else this.etiqueta.set(null);
    });
  }

  /** Lleva la etiqueta sobre el punto activo. Solo corre al cambiar el activo o la cámara, no en cada cuadro. */
  protected ubicarEtiqueta(): void {
    const slug = this.activo();
    const t = this.tarjetas().find((x) => x.equipo.slug === slug);
    const p = t ? this.visor()?.nativeElement.queryHotspot?.('hotspot-' + t.equipo.slug)?.canvasPosition : null;
    this.etiqueta.set(t && p ? { x: p.x, y: p.y, texto: this.nombre(t.equipo.nombre) } : null);
  }

  protected posicion(e: Equipo): string {
    const p = this.puntos()[this.modelo()] ?? {};
    const hay = Object.keys(p);
    const ancla = anclaDe(e, hay);
    const base = p[ancla] ?? p['gps'] ?? [0, 1, 0];
    // Varios equipos en el mismo punto (p. ej. electroimán y control): se separan un poco en alto.
    const iguales = this.tarjetas().filter((t) => anclaDe(t.equipo, hay) === ancla).map((t) => t.equipo.slug);
    const k = Math.max(0, iguales.indexOf(e.slug));
    return `${base[0]}m ${base[1] + k * 0.15}m ${base[2]}m`;
  }
}
