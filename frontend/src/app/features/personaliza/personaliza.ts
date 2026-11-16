import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CATALOGO_LOCAL, TiendaService } from '../../core/services/tienda.service';
import { CopPipe, UiButton, UiChip, UiIcon, UiIconButton, UiToggle } from '../../shared/ui';
import { LeadForm } from '../ecosistema/ecosistema';
import {
  ACTIVOS,
  ActivoId,
  Equipo,
  PLANES,
  PlanId,
  SUSCRIPCIONES,
  accesoriosDe,
  cld,
  definirPlan,
  equiposDeEspacio,
  funcionaCon,
  nombreCategoria,
  rastreadoresDe,
} from './configurador.data';
import { SioKitFoto, TarjetaKit } from './kit-foto';

/** Kit agregado en el paso 1 (legacy: listaDeKits). */
export interface Kit {
  id: number;
  activo: ActivoId;
  equipos: Equipo[];
  cantidad: number;
  /** TRACKING ON/OFF: sus GPS cuentan para el plan. */
  rastreo: boolean;
}

const KITS_KEY = 'siot-kits-v1';
const ORDEN_PLAN: PlanId[] = ['start', 'starter', 'enterprise'];

/**
 * Configurador "Personaliza tu kit" según docs/DISENO_FRONT.md §4.5 (base: legacy indexPersonaliza.html).
 * 1 · Arma tu kit: foto del activo con las piezas encima, ficha lateral, barra de kit pegada al fondo.
 * 2 · Mis kits · 3 · Plan de rastreo (3 opciones, recomendado, duración y alertas) · 4 · Resumen → carrito.
 */
@Component({
  selector: 'app-personaliza',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, CopPipe, LeadForm, SioKitFoto, UiButton, UiChip, UiIcon, UiIconButton, UiToggle],
  templateUrl: './personaliza.html',
})
export class Personaliza {
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly cart = inject(CartService);
  private readonly tienda = inject(TiendaService);

  /** ?activo=moto (withComponentInputBinding). */
  readonly activo = input<string>();
  /** ?equipo=strt3: llega elegido (p. ej. el GPS que se ve marcado en la foto del inicio). */
  readonly equipo = input<string>();
  private equipoAplicado = false;

  protected readonly activos = ACTIVOS;
  protected readonly cld = cld;
  protected readonly nombreCategoria = nombreCategoria;
  protected readonly suscripciones = SUSCRIPCIONES;
  protected readonly planIds = ORDEN_PLAN;
  protected readonly planes = PLANES;
  protected readonly pasos = ['Arma tu kit', 'Mis kits', 'Plan de rastreo', 'Resumen'];

  private readonly catalogo = toSignal(this.tienda.productos$, { initialValue: CATALOGO_LOCAL });

  protected readonly paso = signal(1);
  /** Arranca en Carro: la portada sin acción no ayudaba a empezar. */
  protected readonly activoId = signal<ActivoId | null>('carro');
  private readonly gpsIdx = signal<Record<string, number>>({});
  /** Selección en curso por activo (paso 1). */
  private readonly sel = signal<Record<string, string[]>>({});
  protected readonly cantidad = signal(1);
  protected readonly rastreo = signal(true);
  protected readonly fichaDe = signal<Equipo | null>(null);
  protected readonly aviso = signal(false);

  protected readonly kits = signal<Kit[]>(this.leerKits());
  protected readonly planElegido = signal<PlanId | null>(null);
  protected readonly meses = signal(3);
  /** Alertas desmarcadas por el usuario (todas vienen activas). */
  protected readonly alertasOff = signal<string[]>([]);
  protected readonly agregadoCarrito = signal(false);
  /** Lo que se pasó al carrito: el resumen lo sigue mostrando (antes quedaba en $0 y parecía borrado). */
  private readonly enviado = signal<{ kits: Kit[]; gps: number; equipos: number; plan: number } | null>(null);
  protected readonly kitsResumen = computed(() => this.enviado()?.kits ?? this.kits());
  protected readonly gpsPlanResumen = computed(() => this.enviado()?.gps ?? this.gpsPlan());
  protected readonly resumen = computed(() => this.enviado() ?? { equipos: this.costoEquipos(), plan: this.costoPlan() });
  /** Aviso cuando un accesorio agrega su GPS solo. */
  protected readonly avisoGps = signal('');

  // ── Paso 1 ──
  protected readonly cfg = computed(() => ACTIVOS.find((a) => a.id === this.activoId()));
  protected readonly esEspacio = computed(() => this.cfg()?.grupo === 'espacio');
  private readonly gpsLista = computed(() => {
    const c = this.cfg();
    return c ? rastreadoresDe(c.id, this.catalogo(), c.coords.length - 1) : [];
  });
  protected readonly gpsInfo = computed(() => {
    const l = this.gpsLista();
    return l.length ? { n: ((this.gpsIdx()[this.activoId()!] ?? 0) % l.length) + 1, total: l.length } : null;
  });
  protected readonly gps = computed(() => {
    const l = this.gpsLista();
    return l.length ? l[(this.gpsIdx()[this.activoId()!] ?? 0) % l.length] : undefined;
  });
  private readonly accesorios = computed(() =>
    this.activoId() && !this.esEspacio() ? accesoriosDe(this.activoId()!, this.gps(), this.catalogo()) : [],
  );
  protected readonly sinCupo = computed(() => Math.max(0, this.accesorios().length - ((this.cfg()?.coords.length ?? 1) - 1)));
  protected readonly tarjetas = computed<TarjetaKit[]>(() => {
    const c = this.cfg();
    if (!c) return [];
    const elegidos = this.sel()[c.id] ?? [];
    const equipos = this.esEspacio()
      ? equiposDeEspacio(c.id, this.catalogo()).slice(0, c.coords.length || undefined)
      : [this.gps(), ...this.accesorios().slice(0, c.coords.length - 1)].filter((e): e is Equipo => !!e);
    return equipos.map((e, i) => ({ equipo: e, coord: c.coords[i], seleccionado: elegidos.includes(e.slug), gps: e.categoria === 'GPS' && i === 0 }));
  });
  protected readonly seleccionados = computed<Equipo[]>(() => {
    const ids = this.sel()[this.activoId() ?? ''] ?? [];
    return ids.map((s): Equipo | undefined => this.catalogo().find((p) => p.slug === s)).filter((e): e is Equipo => !!e);
  });
  protected readonly totalKitActual = computed(() => this.seleccionados().reduce((t, e) => t + e.precio, 0) * this.cantidad());
  protected readonly unidad = computed(() => {
    const id = this.activoId();
    return this.esEspacio() ? 'espacios' : id === 'personas' ? 'personas' : id === 'mascotas' ? 'mascotas' : 'vehículos';
  });

  // ── Pasos 2 a 4 ──
  protected readonly gpsPlan = computed(() =>
    this.kits().filter((k) => k.rastreo).reduce((t, k) => t + k.equipos.filter((e) => e.categoria === 'GPS').length * k.cantidad, 0),
  );
  protected readonly recomendado = computed<PlanId>(() =>
    this.kits().reduce<PlanId>((mejor, k) => {
      const p = definirPlan(this.gpsPlan(), k.activo);
      return ORDEN_PLAN.indexOf(p) > ORDEN_PLAN.indexOf(mejor) ? p : mejor;
    }, 'start'),
  );
  protected readonly plan = computed<PlanId>(() => this.planElegido() ?? this.recomendado());
  protected readonly costoEquipos = computed(() => this.kits().reduce((t, k) => t + this.subtotal(k), 0));
  protected readonly costoPlan = computed(() => PLANES[this.plan()].mensual * this.gpsPlan() * this.meses());
  protected readonly total = computed(() => this.costoEquipos() + this.costoPlan());
  protected readonly activosConKit = computed(() => ACTIVOS.filter((a) => this.kits().some((k) => k.activo === a.id)));
  protected readonly alertasActivas = computed(() => PLANES[this.plan()].alertas.filter((a) => !this.alertasOff().includes(a)));

  constructor() {
    effect(() => {
      const a = this.activo();
      if (a && ACTIVOS.some((x) => x.id === a) && a !== this.activoId()) this.activoId.set(a as ActivoId);
    });
    effect(() => {
      const slug = this.equipo()?.toLowerCase();
      const t = this.tarjetas().find((x) => x.equipo.slug === slug);
      if (!slug || !t || this.equipoAplicado) return;
      this.equipoAplicado = true;
      if (!t.seleccionado) untracked(() => this.elegir(t.equipo));
    });
    effect(() => {
      const k = this.kits();
      if (!this.browser) return;
      try {
        localStorage.setItem(KITS_KEY, JSON.stringify(k));
      } catch {}
    });
  }

  private leerKits(): Kit[] {
    if (!this.browser) return [];
    try {
      const l = JSON.parse(localStorage.getItem(KITS_KEY) ?? '[]');
      return Array.isArray(l) ? l.filter((k) => k && Array.isArray(k.equipos) && k.cantidad > 0) : [];
    } catch {
      return [];
    }
  }

  protected readonly nombreEquipo = (e: Equipo) => e.nombre;

  protected subtotal(k: Kit): number {
    return k.equipos.reduce((t, e) => t + e.precio, 0) * k.cantidad;
  }

  protected nombreActivo(id: ActivoId): string {
    return ACTIVOS.find((a) => a.id === id)?.nombre ?? id;
  }

  protected iconoActivo(id: ActivoId): string {
    return ACTIVOS.find((a) => a.id === id)?.icono ?? 'devices';
  }

  protected ir(p: number): void {
    this.paso.set(p);
    this.fichaDe.set(null);
    if (this.browser) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected elegirActivo(id: ActivoId): void {
    this.activoId.set(id);
    this.cantidad.set(1);
    this.fichaDe.set(null);
    this.router.navigate([], { queryParams: { activo: id }, replaceUrl: true });
  }

  /** Tocar una pieza la elige o la quita. Un accesorio necesita su GPS: lo elige también. */
  protected elegir(e: Equipo): void {
    const a = this.activoId()!;
    const gps = this.gps();
    this.sel.update((s) => {
      let l = s[a] ?? [];
      if (l.includes(e.slug)) {
        l = l.filter((x) => x !== e.slug);
        if (e.categoria === 'GPS') l = l.filter((x) => this.catalogo().find((p) => p.slug === x)?.categoria !== 'ACCESORIO');
      } else {
        l = [...l, e.slug];
        if (!this.esEspacio() && e.categoria !== 'GPS' && gps && !l.includes(gps.slug)) {
          l = [gps.slug, ...l];
          this.avisoGps.set('Agregamos el ' + gps.nombre + ': el ' + e.nombre + ' se conecta a él.');
          setTimeout(() => this.avisoGps.set(''), 6000);
        }
      }
      return { ...s, [a]: l };
    });
  }

  /** ⟳: siguiente GPS. Si el actual estaba elegido, lo reemplaza y quita accesorios incompatibles. */
  protected cambiarGps(): void {
    const a = this.activoId()!;
    const antes = this.gps();
    this.gpsIdx.update((g) => ({ ...g, [a]: (g[a] ?? 0) + 1 }));
    const nuevo = this.gps();
    if (this.fichaDe()?.slug === antes?.slug) this.fichaDe.set(nuevo ?? null);
    this.sel.update((s) => {
      let l = s[a] ?? [];
      if (antes && nuevo && l.includes(antes.slug)) {
        l = l.map((x) => (x === antes.slug ? nuevo.slug : x)).filter((x) => {
          const p = this.catalogo().find((q) => q.slug === x);
          return !p || p.categoria !== 'ACCESORIO' || funcionaCon(p, nuevo);
        });
      }
      return { ...s, [a]: l };
    });
  }

  protected estaElegido(e: Equipo): boolean {
    return (this.sel()[this.activoId() ?? ''] ?? []).includes(e.slug);
  }

  protected quitarSeleccion(): void {
    this.sel.update((s) => ({ ...s, [this.activoId()!]: [] }));
    this.cantidad.set(1);
  }

  protected cambiarCantidad(delta: number): void {
    this.cantidad.update((k) => Math.min(99, Math.max(1, k + delta)));
  }

  /** "Agregar kit" (legacy ADD): el kit pasa a Mis kits y la selección se reinicia para armar otro. */
  protected agregarKit(): void {
    const a = this.activoId()!;
    this.kits.update((l) => [
      ...l,
      { id: Date.now(), activo: a, equipos: this.seleccionados(), cantidad: this.cantidad(), rastreo: !this.esEspacio() && this.rastreo() },
    ]);
    this.quitarSeleccion();
    this.fichaDe.set(null);
    this.aviso.set(true);
    this.agregadoCarrito.set(false);
  }

  protected cambiarCantidadKit(k: Kit, delta: number): void {
    this.kits.update((l) => l.map((x) => (x.id === k.id ? { ...x, cantidad: Math.min(99, Math.max(1, x.cantidad + delta)) } : x)));
  }

  protected quitarKit(k: Kit): void {
    this.kits.update((l) => l.filter((x) => x.id !== k.id));
  }

  protected toggleAlerta(a: string): void {
    this.alertasOff.update((l) => (l.includes(a) ? l.filter((x) => x !== a) : [...l, a]));
  }

  /** Qué suma cada plan frente al anterior (las tarjetas solo decían el número de alertas). */
  protected queAgrega(id: PlanId): string {
    const i = ORDEN_PLAN.indexOf(id);
    if (i === 0) return 'Ubicación en tiempo real, SOS, geocerca, velocidad y encendido.';
    const antes = new Set(PLANES[ORDEN_PLAN[i - 1]].alertas);
    const extra = PLANES[id].alertas.filter((a) => !antes.has(a));
    return 'Todo el plan ' + PLANES[ORDEN_PLAN[i - 1]].nombre + ' más: ' + extra.slice(0, 4).join(', ').toLowerCase() + (extra.length > 4 ? ' y ' + (extra.length - 4) + ' más.' : '.');
  }

  protected elegirPlan(p: PlanId): void {
    this.planElegido.set(p);
    this.alertasOff.set([]);
  }

  /** Paso 4: los kits y el plan pasan al carrito (el backend recalcula precios). */
  protected agregarAlCarrito(): void {
    const p = PLANES[this.plan()];
    const etiqueta = SUSCRIPCIONES.find((s) => s.meses === this.meses())?.label ?? '';
    const gpsPorActivo = new Map<ActivoId, number>();
    for (const k of this.kits()) {
      // Registro del kit (tabla kit_configurado → CRM). Si falla, la compra sigue igual.
      this.tienda
        .guardarKit({ linea: 'startiot', activo: k.activo, items: k.equipos.map((e) => ({ slug: e.slug, cantidad: k.cantidad })) })
        .subscribe({ error: () => {} });
      for (const e of k.equipos) {
        this.cart.add({ slug: e.slug, nombre: e.nombre, precio: e.precio, imagen: e.imagen, detalle: `Kit ${this.nombreActivo(k.activo)}` }, k.cantidad);
      }
      if (k.rastreo) {
        const n = k.equipos.filter((e) => e.categoria === 'GPS').length * k.cantidad;
        if (n) gpsPorActivo.set(k.activo, (gpsPorActivo.get(k.activo) ?? 0) + n);
      }
    }
    for (const [activo, n] of gpsPorActivo) {
      this.cart.add(
        {
          slug: `plan-${this.plan()}-${activo}-${this.meses()}`,
          nombre: `Plan ${p.nombre} · ${etiqueta}`,
          // Precio por GPS; cantidad = GPS. El backend recalcula con la misma tabla (Precios.java).
          precio: p.mensual * this.meses(),
          imagen: '',
          detalle: `${this.nombreActivo(activo)} · ${this.alertasActivas().length} alertas activas`,
        },
        n,
      );
    }
    this.enviado.set({ kits: this.kits(), gps: this.gpsPlan(), equipos: this.costoEquipos(), plan: this.costoPlan() });
    this.kits.set([]);
    this.agregadoCarrito.set(true);
  }
}
