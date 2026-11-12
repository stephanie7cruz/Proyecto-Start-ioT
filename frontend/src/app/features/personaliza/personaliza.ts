import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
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
  PORTADA,
  SUSCRIPCIONES,
  accesoriosDe,
  cld,
  definirPlan,
  equiposDeEspacio,
  funcionaCon,
  rastreadoresDe,
} from './configurador.data';
import { SioKitFoto, TarjetaKit } from './kit-foto';

/**
 * "Personaliza tu kit" con la experiencia del legacy (legacy-html/Index/indexPersonaliza.html):
 * eliges qué proteger, ves la foto con los equipos encima, tocas los que quieres, ⟳ cambia el GPS
 * (y aparecen sus accesorios compatibles) y abajo ves el total, el rastreo, cuántos kits y Agregar.
 * Todo en una pantalla. Casa y oficina usan los equipos de seguridad del catálogo (o se cotizan).
 */
@Component({
  selector: 'app-personaliza',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CopPipe, LeadForm, SioKitFoto, UiButton, UiChip, UiIcon, UiIconButton, UiToggle],
  templateUrl: './personaliza.html',
})
export class Personaliza {
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);

  /** ?activo=moto (withComponentInputBinding). */
  readonly activo = input<string>();

  protected readonly activos = ACTIVOS;
  protected readonly portada = PORTADA;
  protected readonly cld = cld;
  protected readonly suscripciones = SUSCRIPCIONES;

  private readonly catalogo = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });

  protected readonly activoId = signal<ActivoId | null>(null);
  /** Rastreador mostrado por activo (el botón ⟳ avanza). */
  private readonly gpsIdx = signal<Record<string, number>>({});
  /** Selección por activo: cambiar de carro a moto no borra lo elegido. */
  private readonly sel = signal<Record<string, string[]>>({});
  protected readonly kits = signal(1);
  protected readonly rastreo = signal(true);
  protected readonly meses = signal(3);
  protected readonly verAlertas = signal(false);
  protected readonly agregado = signal(false);

  protected readonly cfg = computed(() => ACTIVOS.find((a) => a.id === this.activoId()));
  protected readonly esEspacio = computed(() => this.cfg()?.grupo === 'espacio');

  private readonly gpsLista = computed(() => {
    const c = this.cfg();
    return c ? rastreadoresDe(c.id, this.catalogo(), c.coords.length - 1) : [];
  });
  protected readonly gps = computed(() => {
    const l = this.gpsLista();
    return l.length ? l[(this.gpsIdx()[this.activoId()!] ?? 0) % l.length] : undefined;
  });

  /** Tarjetas sobre la foto: el GPS en coords[0] y sus accesorios compatibles después (legacy pintarProductos). */
  protected readonly tarjetas = computed<TarjetaKit[]>(() => {
    const c = this.cfg();
    if (!c) return [];
    const elegidos = this.sel()[c.id] ?? [];
    const equipos = this.esEspacio()
      ? equiposDeEspacio(c.id, this.catalogo())
      : [this.gps(), ...this.accesorios().slice(0, c.coords.length - 1)].filter((e): e is Equipo => !!e);
    return equipos.map((e, i) => ({
      equipo: e,
      coord: c.coords[i],
      seleccionado: elegidos.includes(e.slug),
      gps: e.categoria === 'GPS' && i === 0,
    }));
  });

  private readonly accesorios = computed(() =>
    this.activoId() && !this.esEspacio() ? accesoriosDe(this.activoId()!, this.gps(), this.catalogo()) : [],
  );
  /** Accesorios que no caben en los círculos de la foto: se ofrecen en la tienda. */
  protected readonly sinCupo = computed(() => Math.max(0, this.accesorios().length - ((this.cfg()?.coords.length ?? 1) - 1)));

  protected readonly seleccionados = computed<Equipo[]>(() => {
    const ids = this.sel()[this.activoId() ?? ''] ?? [];
    return ids.map((s): Equipo | undefined => this.catalogo().find((p) => p.slug === s)).filter((e): e is Equipo => !!e);
  });
  protected readonly gpsPorKit = computed(() => this.seleccionados().filter((e) => e.categoria === 'GPS').length);
  protected readonly totalGps = computed(() => this.gpsPorKit() * this.kits());
  protected readonly planId = computed(() => definirPlan(this.totalGps(), this.activoId() ?? 'carro'));
  protected readonly plan = computed(() => PLANES[this.planId()]);
  protected readonly conPlan = computed(() => this.rastreo() && this.totalGps() > 0);
  protected readonly costoEquipos = computed(() => this.seleccionados().reduce((t, e) => t + e.precio, 0) * this.kits());
  protected readonly costoPlan = computed(() => (this.conPlan() ? this.plan().mensual * this.totalGps() * this.meses() : 0));
  protected readonly total = computed(() => this.costoEquipos() + this.costoPlan());

  constructor() {
    effect(() => {
      const a = this.activo();
      if (a && ACTIVOS.some((x) => x.id === a) && a !== this.activoId()) this.activoId.set(a as ActivoId);
    });
  }

  protected elegirActivo(id: ActivoId): void {
    this.activoId.set(id);
    this.kits.set(1);
    this.agregado.set(false);
    this.router.navigate([], { queryParams: { activo: id }, replaceUrl: true });
  }

  /** Tocar una tarjeta la selecciona o la quita. Un accesorio necesita su GPS: lo selecciona también. */
  protected elegir(e: Equipo): void {
    const a = this.activoId()!;
    const gps = this.gps();
    this.agregado.set(false);
    this.sel.update((s) => {
      let l = s[a] ?? [];
      if (l.includes(e.slug)) {
        l = l.filter((x) => x !== e.slug);
        // Sin el GPS, sus accesorios no funcionan.
        if (e.categoria === 'GPS') l = l.filter((x) => this.catalogo().find((p) => p.slug === x)?.categoria !== 'ACCESORIO');
      } else {
        l = [...l, e.slug];
        if (!this.esEspacio() && e.categoria !== 'GPS' && gps && !l.includes(gps.slug)) l = [gps.slug, ...l];
      }
      return { ...s, [a]: l };
    });
  }

  /** ⟳: siguiente rastreador. Si el actual estaba elegido, lo reemplaza y quita accesorios incompatibles. */
  protected cambiarGps(): void {
    const a = this.activoId()!;
    const antes = this.gps();
    this.gpsIdx.update((g) => ({ ...g, [a]: (g[a] ?? 0) + 1 }));
    const nuevo = this.gps();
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

  protected limpiar(): void {
    this.sel.update((s) => ({ ...s, [this.activoId()!]: [] }));
    this.kits.set(1);
    this.agregado.set(false);
  }

  protected cambiarKits(delta: number): void {
    this.kits.update((k) => Math.min(99, Math.max(1, k + delta)));
  }

  protected agregar(): void {
    const c = this.cfg()!;
    for (const e of this.seleccionados()) {
      this.cart.add({ slug: e.slug, nombre: e.nombre, precio: e.precio, imagen: e.imagen, detalle: `Kit ${c.nombre}` }, this.kits());
    }
    if (this.conPlan()) {
      const etiqueta = SUSCRIPCIONES.find((s) => s.meses === this.meses())?.label ?? '';
      this.cart.add(
        {
          slug: `plan-${this.planId()}-${c.id}-${this.meses()}`,
          nombre: `Plan ${this.plan().nombre} · ${etiqueta}`,
          // Precio por equipo GPS; cantidad = equipos. El backend recalcula con la misma tabla (Precios.java).
          precio: this.plan().mensual * this.meses(),
          imagen: '',
          detalle: `Rastreo en tiempo real · ${c.nombre}`,
        },
        this.totalGps(),
      );
    }
    // Como en el legacy: el kit queda agregado y la selección se reinicia para armar otro.
    this.sel.update((s) => ({ ...s, [c.id]: [] }));
    this.kits.set(1);
    this.agregado.set(true);
  }
}
