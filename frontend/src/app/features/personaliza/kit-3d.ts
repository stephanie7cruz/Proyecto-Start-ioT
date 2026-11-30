import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  CUSTOM_ELEMENTS_SCHEMA, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, computed, effect, inject, input, output,
  signal, viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';
import { CopPipe, UiIcon } from '../../shared/ui';
import { Equipo, anclaDe, cld, nombreVisible } from './configurador.data';
import { TarjetaKit } from './kit-foto';

type Puntos = Record<string, Record<string, [number, number, number]>>;
type Credito = { nombre: string; autor: string; licencia: string };

/** Escenario 360° de cada modelo (frontend/public/3d/ambientes, Poly Haven CC0): da fondo, luz y reflejos reales. */
const AMBIENTES: Record<string, string> = {
  carro: 'urban_street_01', moto: 'urban_street_01', camion: 'urban_street_01', flotas: 'urban_street_01',
  carga: 'cloudy_cliffside_road', casa: 'residential_garden', finca: 'citrus_orchard_road', perro: 'citrus_orchard_road',
  edificio: 'pretville_street', persona: 'pretville_street', apartamento: 'lebombo',
};
/** Ancho de una tarjeta (px) y margen al borde. */
const TARJETA = 196;
const MARGEN = 14;

/**
 * Visor 3D del configurador, al estilo del legacy: el modelo real dentro de su escenario 360°, las tarjetas de
 * los equipos a los lados y una flecha de cada tarjeta al lugar exacto donde se instala. Las flechas siguen al
 * modelo mientras gira (queryHotspot en cada cambio de cámara). <model-viewer> se descarga solo en el navegador.
 */
@Component({
  selector: 'sio-kit-3d',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [CopPipe, UiIcon],
  template: `
    <div #marco class="relative aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-[var(--sys-bg-sunken)] shadow-elev-2 lg:aspect-auto lg:h-[max(360px,calc(100svh-var(--resta,17rem)))]">
      <model-viewer
        #visor
        class="absolute inset-0 block size-full"
        [attr.src]="'/3d/' + modelo() + '.glb'"
        [attr.alt]="alt()"
        [attr.skybox-image]="ambiente()"
        [attr.environment-image]="ambiente()"
        [attr.skybox-height]="modelo() === 'apartamento' ? null : altoSuelo()"
        camera-controls
        [attr.auto-rotate]="tocado() ? null : ''"
        auto-rotate-delay="2500"
        rotation-per-second="8deg"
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
            [attr.aria-label]="(t.seleccionado ? 'Quitar ' : 'Elegir ') + t.equipo.nombre"
            (click)="tocar(t.equipo)"
          ></button>
        }
        }
      </model-viewer>

      <!-- Carga del modelo y su ambiente (pesan varios MB): progreso real, la lista de equipos ya se puede usar. -->
      @if (avance() < 1) {
        <div class="carga-3d" role="status" aria-live="polite">
          <span>Cargando el modelo 3D… {{ (avance() * 100).toFixed(0) }}%</span>
          <span class="barra-3d"><span [style.width.%]="avance() * 100"></span></span>
        </div>
      }

      <!-- Flechas: de cada tarjeta al punto del modelo (escritorio) -->
      <svg class="pointer-events-none absolute inset-0 size-full max-lg:hidden" aria-hidden="true">
        @for (f of flechas(); track f.slug) {
          <path class="halo" [attr.d]="f.d" />
          <path class="flecha" [class.elegida]="f.elegida" [class.oculta]="!f.visible" [attr.d]="f.d" />
          <circle class="remate" [class.elegida]="f.elegida" [attr.cx]="f.x2" [attr.cy]="f.y2" r="4" />
        }
      </svg>

      <!-- Tarjetas de los equipos a los lados (escritorio) -->
      <ul class="absolute inset-0 max-lg:hidden" aria-label="Equipos para tu escudo">
        @for (c of tarjetasPos(); track c.t.equipo.slug) {
          <li class="placa-clara absolute" [style.left.px]="c.x" [style.top.px]="c.y" [style.width.px]="ancho">
            <button
              type="button"
              class="tarjeta flex h-[68px] w-full cursor-pointer items-center gap-2.5 rounded-[10px] bg-surface p-2 pr-3 text-left text-fg shadow-elev-2"
              [class.elegida]="c.t.seleccionado"
              [attr.aria-pressed]="c.t.seleccionado"
              [attr.aria-label]="(c.t.seleccionado ? 'Quitar ' : 'Elegir ') + c.t.equipo.nombre"
              (click)="tocar(c.t.equipo)"
              (mouseenter)="resaltado.set(c.t.equipo.slug)"
              (mouseleave)="resaltado.set(null)"
            >
              <span class="grid size-12 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-surface-2">
                @if (c.t.equipo.imagen) {
                  <img [src]="cld(c.t.equipo.imagen, 160)" alt="" class="size-11 object-contain mix-blend-multiply" />
                } @else {
                  <ui-icon name="inventory_2" [size]="24" class="text-fg-subtle" />
                }
              </span>
              <span class="min-w-0">
                <span class="line-clamp-2 block text-[12.5px] leading-tight font-semibold">{{ nombre(c.t.equipo.nombre) }}</span>
                <span class="tnum block text-[12px] text-fg-muted">{{ c.t.equipo.precio | cop }}</span>
              </span>
              @if (c.t.seleccionado) {
                <span class="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-action text-white shadow-elev-1" aria-hidden="true"><ui-icon name="check" [size]="16" /></span>
              }
            </button>
          </li>
        }
      </ul>

      @if (gpsInfo(); as g) {
        @if (g.total > 1) {
          <button type="button" class="absolute top-2 left-1/2 flex h-9 -translate-x-1/2 cursor-pointer items-center gap-1 rounded-full bg-surface px-space-sm text-label-md font-semibold text-fg shadow-elev-2" (click)="cambiarGps.emit()">
            <ui-icon name="sync" [size]="16" />Otro GPS ({{ g.n }} de {{ g.total }})
          </button>
        }
      }
      <!-- La pista se va al primer toque; en celular va arriba a la izquierda y corta, para no tapar el modelo. -->
      @if (!tocado() && avance() >= 1) {
        <p class="pointer-events-none absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[var(--sys-scrim)] px-space-sm py-1 text-label-sm text-white max-lg:top-12 max-lg:bottom-auto max-lg:left-2 max-lg:translate-x-0">
          <ui-icon name="360" [size]="16" /><span class="lg:hidden">Gira con el dedo</span><span class="max-lg:hidden">Gira con el mouse · acerca con la rueda</span>
        </p>
      }
      @if (credito()) {
        <p class="pointer-events-none absolute right-2 bottom-1 max-w-[50%] truncate text-right text-[9px] text-white/60">Modelo 3D: {{ credito() }} · Ambiente: Poly Haven</p>
      }
    </div>
  `,
  styles: `
    model-viewer { --poster-color: transparent; }
    model-viewer::part(default-progress-bar) { display: none; }
    .carga-3d { position: absolute; left: 50%; bottom: 1rem; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: .4rem; padding: .6rem 1rem; border-radius: .75rem; background: var(--color-surface); box-shadow: var(--x-sombra-2); font-size: .875rem; color: var(--color-fg); }
    .barra-3d { display: block; width: 12rem; height: .3rem; border-radius: 999px; background: var(--color-line); overflow: hidden; }
    .barra-3d span { display: block; height: 100%; background: var(--x-iot); transition: width .2s; }
    .punto {
      width: 16px; height: 16px; padding: 0; border: 0; border-radius: 9999px; cursor: pointer; background: var(--p-white);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--p-slate-950) 70%, transparent), var(--elev-2);
    }
    .punto:not([data-visible]) { opacity: .45; }
    .punto.elegido { width: 20px; height: 20px; background: var(--brand-accent); box-shadow: 0 0 0 3px var(--p-white), 0 0 0 6px color-mix(in srgb, var(--p-slate-950) 60%, transparent); animation: latido 1.6s ease-out infinite; }
    .halo { fill: none; stroke: color-mix(in srgb, var(--p-slate-950) 55%, transparent); stroke-width: 5; stroke-linecap: round; }
    .flecha { fill: none; stroke: var(--p-white); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
    .flecha.elegida { stroke: var(--brand-accent); stroke-width: 2.5; opacity: 1; }
    .flecha.oculta { opacity: .5; }
    .remate { fill: var(--p-white); stroke: color-mix(in srgb, var(--p-slate-950) 70%, transparent); stroke-width: 2; }
    .remate.elegida { fill: var(--brand-accent); }
    .tarjeta { transition: transform .2s ease, box-shadow .2s ease; position: relative; }
    .tarjeta:hover { transform: translateY(-2px); }
    .tarjeta.elegida { box-shadow: 0 0 0 3px var(--brand-accent), var(--elev-3); }
    @keyframes latido { 0% { box-shadow: 0 0 0 3px var(--p-white), 0 0 0 0 color-mix(in srgb, var(--brand-accent) 70%, transparent); } 100% { box-shadow: 0 0 0 3px var(--p-white), 0 0 0 16px transparent; } }
    @media (prefers-reduced-motion: reduce) { .punto.elegido { animation: none; } .tarjeta { transition: none; } }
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
  protected readonly ancho = TARJETA;
  protected readonly nombre = nombreVisible;
  protected readonly tocado = signal(false);
  /** Progreso de carga del modelo y su ambiente (0 a 1), del evento progress de model-viewer. */
  protected readonly avance = signal(0);
  protected readonly objetivo = signal<string | null>(null);
  protected readonly orbita = signal<string | null>(null);
  protected readonly resaltado = signal<string | null>(null);

  private readonly marco = viewChild<ElementRef<HTMLElement>>('marco');
  private readonly visor = viewChild<ElementRef<HTMLElement & { queryHotspot(n: string): { canvasPosition: { x: number; y: number }; facingCamera: boolean } | null }>>('visor');
  /** Tamaño del lienzo y posición en pantalla de cada punto (se recalcula en cada cambio de cámara). */
  private readonly tam = signal({ w: 0, h: 0 });
  private readonly enPantalla = signal<Record<string, { x: number; y: number; visible: boolean }>>({});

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

  /**
   * Orden de las tarjetas: cada una va del lado de la pantalla donde cae su punto y, dentro del lado, en el orden
   * de alto de los puntos, así las flechas casi no se cruzan. Se fija con la primera medición de cada modelo para
   * que las tarjetas no salten mientras el modelo gira.
   */
  private readonly orden = signal<{ izq: string[]; der: string[] } | null>(null);

  protected readonly tarjetasPos = computed(() => {
    const { w, h } = this.tam();
    const t = this.tarjetas();
    const o = this.orden();
    const izq = o ? t.filter((x) => o.izq.includes(x.equipo.slug)).sort((a, b) => o.izq.indexOf(a.equipo.slug) - o.izq.indexOf(b.equipo.slug)) : t.filter((_, i) => i % 2 === 0);
    const der = o ? t.filter((x) => !o.izq.includes(x.equipo.slug)).sort((a, b) => o.der.indexOf(a.equipo.slug) - o.der.indexOf(b.equipo.slug)) : t.filter((_, i) => i % 2 === 1);
    const alto = 68;
    const columna = (lista: TarjetaKit[], esIzq: boolean) =>
      lista.map((tarjeta, fila) => {
        const y = Math.round(((fila + 1) / (lista.length + 1)) * h - alto / 2);
        return { t: tarjeta, izq: esIzq, x: esIzq ? MARGEN : w - TARJETA - MARGEN, y, cy: y + alto / 2 };
      });
    return [...columna(izq, true), ...columna(der, false)];
  });

  /** Curva de cada tarjeta a su punto en el modelo. */
  protected readonly flechas = computed(() => {
    const pos = this.enPantalla();
    return this.tarjetasPos()
      .map((c) => {
        const p = pos[c.t.equipo.slug];
        if (!p) return null;
        const x1 = c.izq ? c.x + TARJETA : c.x;
        const y1 = c.cy;
        const codo = c.izq ? Math.min(x1 + 28, p.x) : Math.max(x1 - 28, p.x);
        return {
          slug: c.t.equipo.slug, x2: p.x, y2: p.y, visible: p.visible,
          elegida: c.t.seleccionado || this.resaltado() === c.t.equipo.slug,
          d: `M ${x1} ${y1} L ${codo} ${y1} L ${p.x} ${p.y}`,
        };
      })
      .filter((f): f is NonNullable<typeof f> => !!f);
  });

  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    if (browser) {
      import('@google/model-viewer');
      // Las flechas siguen al modelo cuadro a cuadro (giro, zoom, cambio de tamaño): ≤10 consultas por cuadro.
      let vivo = true;
      const ciclo = () => {
        if (!vivo) return;
        this.medir();
        requestAnimationFrame(ciclo);
      };
      requestAnimationFrame(ciclo);
      inject(DestroyRef).onDestroy(() => (vivo = false));
    }
    // Al cambiar de modelo, la cámara vuelve a la vista de tres cuartos por delante (el frente mira a +X).
    effect(() => {
      this.modelo();
      this.objetivo.set(null);
      this.orbita.set('55deg 72deg auto');
      this.enPantalla.set({});
      this.orden.set(null);
    });
    // Otro GPS u otros equipos: se vuelve a decidir el orden.
    effect(() => {
      this.tarjetas();
      this.orden.set(null);
    });
    // Si cambian los equipos (otro GPS, otro espacio), se vuelven a ubicar las flechas.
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

  /** Lee del visor dónde cae cada punto en pantalla. */
  protected medir(): void {
    const v = this.visor()?.nativeElement;
    const m = this.marco()?.nativeElement;
    if (!v || !m || typeof v.queryHotspot !== 'function') return;
    const { w, h: alto } = this.tam();
    if (w !== m.clientWidth || alto !== m.clientHeight) this.tam.set({ w: m.clientWidth, h: m.clientHeight });
    const antes = this.enPantalla();
    const pos: Record<string, { x: number; y: number; visible: boolean }> = {};
    let cambio = false;
    for (const t of this.tarjetas()) {
      const h = v.queryHotspot('hotspot-' + t.equipo.slug);
      if (!h) continue;
      const p = { x: Math.round(h.canvasPosition.x), y: Math.round(h.canvasPosition.y), visible: h.facingCamera };
      const a = antes[t.equipo.slug];
      if (!a || a.x !== p.x || a.y !== p.y || a.visible !== p.visible) cambio = true;
      pos[t.equipo.slug] = p;
    }
    // Solo se avisa a Angular si algo se movió: con el modelo quieto no hay trabajo.
    if (cambio || Object.keys(antes).length !== Object.keys(pos).length) this.enPantalla.set(pos);
    // Primera medición completa del modelo: se decide el lado y el orden de cada tarjeta.
    const slugs = this.tarjetas().map((t) => t.equipo.slug);
    if (!this.orden() && slugs.length && slugs.every((x) => pos[x])) {
      const porY = (a: string, b: string) => pos[a].y - pos[b].y;
      let izq = slugs.filter((x) => pos[x].x < m.clientWidth / 2).sort(porY);
      let der = slugs.filter((x) => pos[x].x >= m.clientWidth / 2).sort(porY);
      // Que ningún lado quede con más de la mitad + 1 (si no, las tarjetas no caben).
      while (izq.length > der.length + 1) der = [...der, izq.pop()!].sort(porY);
      while (der.length > izq.length + 1) izq = [...izq, der.pop()!].sort(porY);
      this.orden.set({ izq, der });
    }
  }

  /** Elige el equipo y acerca la cámara a donde se instala. */
  protected tocar(e: Equipo): void {
    this.tocado.set(true);
    this.objetivo.set(this.posicion(e));
    this.orbita.set('auto auto 80%');
    this.elegir.emit(e);
  }
}
