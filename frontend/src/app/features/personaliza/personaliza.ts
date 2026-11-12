import { NgOptimizedImage, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CATALOGO_LOCAL, TiendaService, mensajeError } from '../../core/services/tienda.service';
import { CopPipe, PuntoEscena, SioEscena, UiBadge, UiButton, UiCard, UiChip, UiIcon, UiIconButton, UiToggle } from '../../shared/ui';
import { LeadForm } from '../ecosistema/ecosistema';
import {
  ACTIVOS,
  ActivoId,
  ESCENAS,
  Equipo,
  Objetivo,
  PLANES,
  SUSCRIPCIONES,
  candidatos,
  cld,
  definirPlan,
  funcionaCon,
  necesitaRamal,
  nombreCategoria,
} from './configurador.data';

export interface Linea {
  o: Objetivo;
  /** null = aún no hay equipo publicado para este objetivo: se cotiza. */
  equipo: Equipo | null;
  alternativas: Equipo[];
  recomendado: boolean;
  cantidad: number;
  /** false = el equipo no funciona con el rastreador elegido. */
  ok: boolean;
}

type Instalacion = 'tecnico' | 'yo';

/**
 * Configurador "Arma tu kit" en 5 pasos: qué proteges → qué quieres lograr → así queda → plan e instalación → resumen.
 * Parte de la necesidad, no del producto: el sistema recomienda el equipo y el usuario solo lo cambia si quiere.
 * Vehículos (rastreo + accesorios compatibles) y espacios (acceso, cámaras, alarma) con el catálogo de la API.
 */
@Component({
  selector: 'app-personaliza',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, CopPipe, LeadForm, SioEscena, UiBadge, UiButton, UiCard, UiChip, UiIcon, UiIconButton, UiToggle],
  templateUrl: './personaliza.html',
})
export class Personaliza {
  private readonly router = inject(Router);
  private readonly tienda = inject(TiendaService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly cart = inject(CartService);

  /** ?activo=moto (withComponentInputBinding): entra directo al paso 2. */
  readonly activo = input<string>();

  protected readonly cld = cld;
  protected readonly nombreCategoria = nombreCategoria;
  protected readonly suscripciones = SUSCRIPCIONES;
  protected readonly vehiculosLista = ACTIVOS.filter((a) => a.grupo === 'vehiculo');
  protected readonly espaciosLista = ACTIVOS.filter((a) => a.grupo === 'espacio');

  private readonly catalogo = toSignal(this.tienda.productos$, { initialValue: CATALOGO_LOCAL });

  protected readonly activoId = signal<ActivoId | null>(null);
  protected readonly paso = signal(1);
  /** Objetivos elegidos por espacio (cambiar de carro a moto no borra lo armado). */
  private readonly quiere = signal<Record<string, string[]>>({});
  /** Equipo cambiado a mano, por `${activo}:${objetivo}`. */
  private readonly cambio = signal<Record<string, string>>({});
  private readonly cant = signal<Record<string, number>>({});
  protected readonly puntoId = signal<string | null>(null);
  protected readonly abierto = signal<string | null>(null);
  protected readonly vehiculos = signal(1);
  protected readonly rastreo = signal(true);
  protected readonly meses = signal(3);
  protected readonly verAlertas = signal(false);
  protected readonly instalacion = signal<Instalacion>('tecnico');
  protected readonly agregado = signal(false);
  protected readonly guardando = signal(false);
  protected readonly kitCodigo = signal('');
  protected readonly kitError = signal('');

  protected readonly cfg = computed(() => ACTIVOS.find((a) => a.id === this.activoId()));
  protected readonly esVehiculo = computed(() => this.cfg()?.grupo === 'vehiculo');
  protected readonly objetivos = computed<Objetivo[]>(() => ESCENAS[this.activoId() ?? 'carro'] ?? []);
  private readonly cands = computed(() => {
    const a = this.activoId() ?? 'carro';
    return new Map(this.objetivos().map((o) => [o.id, candidatos(o, a, this.catalogo())]));
  });
  protected readonly elegidos = computed(() =>
    this.objetivos().filter((o) => o.base || (this.quiere()[this.activoId() ?? ''] ?? []).includes(o.id)),
  );

  /** Rastreador: el elegido a mano o el primero que funciona con todo lo que el usuario quiere lograr. */
  protected readonly gps = computed<Equipo | undefined>(() => {
    const base = this.objetivos().find((o) => o.base);
    if (!base) return undefined;
    const lista = this.cands().get(base.id) ?? [];
    const elegido = lista.find((p) => p.slug === this.cambio()[this.clave(base)]);
    if (elegido) return elegido;
    const necesarios = this.elegidos().filter((o) => o.requiereRastreador && (this.cands().get(o.id) ?? []).length);
    return lista.find((g) => necesarios.every((o) => this.cands().get(o.id)!.some((e) => funcionaCon(e, g)))) ?? lista[0];
  });

  protected readonly lineas = computed<Linea[]>(() =>
    this.elegidos().map((o) => {
      const k = this.clave(o);
      const lista = this.cands().get(o.id) ?? [];
      const gps = this.gps();
      if (o.base) return { o, equipo: gps ?? null, alternativas: lista, recomendado: !this.cambio()[k], cantidad: 1, ok: true };
      const elegido = lista.find((e) => e.slug === this.cambio()[k]);
      const sirven = o.requiereRastreador ? lista.filter((e) => funcionaCon(e, gps)) : lista;
      const equipo = elegido ?? sirven[0] ?? lista[0] ?? null;
      return {
        o,
        equipo,
        alternativas: lista,
        recomendado: !elegido,
        cantidad: o.cantidad ? (this.cant()[k] ?? 1) : 1,
        ok: !o.requiereRastreador || !equipo || funcionaCon(equipo, gps),
      };
    }),
  );

  /** Se agrega solo: el arnés que necesita un rastreador cableado. */
  protected readonly ramal = computed(() =>
    this.esVehiculo() && necesitaRamal(this.gps()) ? this.catalogo().find((p) => p.slug === 'strt10') : undefined,
  );
  protected readonly conEquipo = computed(() => this.lineas().filter((l) => l.equipo));
  protected readonly cotizar = computed(() => this.lineas().filter((l) => !l.equipo));
  protected readonly cotizarTitulos = computed(() => this.cotizar().map((l) => l.o.titulo.toLowerCase()).join(', '));
  protected readonly alertas = computed(() => this.lineas().filter((l) => !l.ok));
  private readonly mult = computed(() => (this.esVehiculo() ? this.vehiculos() : 1));
  protected readonly unidades = computed(
    () => (this.conEquipo().reduce((t, l) => t + l.cantidad, 0) + (this.ramal() ? 1 : 0)) * this.mult(),
  );

  protected readonly totalGps = computed(
    () => this.conEquipo().filter((l) => l.equipo!.categoria === 'GPS').reduce((t, l) => t + l.cantidad, 0) * this.mult(),
  );
  protected readonly planId = computed(() => definirPlan(this.totalGps(), this.activoId() ?? 'carro'));
  protected readonly plan = computed(() => PLANES[this.planId()]);
  protected readonly conPlan = computed(() => this.rastreo() && this.totalGps() > 0);
  protected readonly costoEquipos = computed(
    () => (this.conEquipo().reduce((t, l) => t + l.equipo!.precio * l.cantidad, 0) + (this.ramal()?.precio ?? 0)) * this.mult(),
  );
  protected readonly costoPlan = computed(() => (this.conPlan() ? this.plan().mensual * this.totalGps() * this.meses() : 0));
  protected readonly total = computed(() => this.costoEquipos() + this.costoPlan());

  protected readonly puntos = computed<PuntoEscena[]>(() =>
    this.lineas().map((l, i) => ({
      id: l.o.id,
      x: l.o.x,
      y: l.o.y,
      n: i + 1,
      titulo: l.o.titulo,
      estado: !l.equipo ? 'cotizar' : l.ok ? 'listo' : 'alerta',
    })),
  );

  protected readonly pasos = computed(() => [
    'Qué proteges',
    'Qué quieres lograr',
    'Así queda',
    this.totalGps() ? 'Plan e instalación' : 'Instalación',
    'Resumen',
  ]);

  protected readonly solicitud = computed(() => {
    const c = this.cfg();
    if (!c) return '';
    const partes = [`Quiero cotizar un kit para ${c.nombre.toLowerCase()}.`];
    if (this.cotizar().length) partes.push(`Sin precio en la tienda: ${this.cotizar().map((l) => l.o.titulo.toLowerCase()).join(', ')}.`);
    if (this.conEquipo().length) partes.push(`Equipos elegidos: ${this.conEquipo().map((l) => `${l.cantidad} × ${l.equipo!.nombre}`).join(', ')}.`);
    partes.push(this.instalacion() === 'tecnico' ? 'Necesito instalación con técnico.' : 'Lo instalo yo.');
    return partes.join(' ');
  });

  constructor() {
    effect(() => {
      const a = this.activo() as ActivoId | undefined;
      if (a && ESCENAS[a] && a !== this.activoId()) {
        this.activoId.set(a);
        this.paso.set(2);
      }
    });
  }

  private clave(o: Objetivo): string {
    return `${this.activoId()}:${o.id}`;
  }

  protected desde(o: Objetivo): number | null {
    const lista = this.cands().get(o.id) ?? [];
    return lista.length ? Math.min(...lista.map((e) => e.precio)) : null;
  }

  protected readonly hoy = new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });

  /** Número del punto en la escena (el mismo en la lista de materiales y en el plano impreso). */
  protected numero(l: Linea): number {
    return this.lineas().indexOf(l) + 1;
  }

  /** Plano simple (N4): el navegador lo guarda como PDF con la escena numerada y la lista de materiales. */
  protected imprimir(): void {
    if (this.browser) window.print();
  }

  protected funciona(e: Equipo): boolean {
    return funcionaCon(e, this.gps());
  }

  protected quiereObjetivo(o: Objetivo): boolean {
    return !!o.base || (this.quiere()[this.activoId() ?? ''] ?? []).includes(o.id);
  }

  protected elegirActivo(id: ActivoId): void {
    this.activoId.set(id);
    this.agregado.set(false);
    this.kitCodigo.set('');
    this.puntoId.set(null);
    this.router.navigate([], { queryParams: { activo: id }, replaceUrl: true });
    this.ir(2);
  }

  protected toggleObjetivo(o: Objetivo): void {
    if (o.base) return;
    const a = this.activoId()!;
    this.agregado.set(false);
    this.quiere.update((q) => {
      const actual = q[a] ?? [];
      return { ...q, [a]: actual.includes(o.id) ? actual.filter((x) => x !== o.id) : [...actual, o.id] };
    });
  }

  protected cambiarEquipo(o: Objetivo, slug: string): void {
    this.cambio.update((c) => ({ ...c, [this.clave(o)]: slug }));
    this.abierto.set(null);
    this.agregado.set(false);
  }

  protected setCantidad(o: Objetivo, n: number): void {
    this.cant.update((c) => ({ ...c, [this.clave(o)]: Math.min(50, Math.max(1, n)) }));
    this.agregado.set(false);
  }

  protected cambiarVehiculos(delta: number): void {
    this.vehiculos.update((v) => Math.min(99, Math.max(1, v + delta)));
    this.agregado.set(false);
  }

  protected verPunto(id: string): void {
    this.puntoId.set(id);
    if (this.browser) document.getElementById(`linea-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  protected ir(p: number): void {
    this.paso.set(Math.min(5, Math.max(1, p)));
    if (this.browser) document.getElementById('configurador')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected agregarAlCarrito(): void {
    const c = this.cfg()!;
    const con = this.instalacion() === 'tecnico' ? ' · instalación con técnico' : '';
    for (const l of this.conEquipo()) {
      const e = l.equipo!;
      this.cart.add({ slug: e.slug, nombre: e.nombre, precio: e.precio, imagen: e.imagen, detalle: `Kit ${c.nombre} · ${l.o.donde}${con}` }, l.cantidad * this.mult());
    }
    const r = this.ramal();
    if (r) this.cart.add({ slug: r.slug, nombre: r.nombre, precio: r.precio, imagen: r.imagen, detalle: `Kit ${c.nombre} · conexión del rastreador` }, this.mult());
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
    this.agregado.set(true);
  }

  protected guardarKit(): void {
    const items = this.conEquipo().map((l) => ({ slug: l.equipo!.slug, cantidad: l.cantidad * this.mult() }));
    const r = this.ramal();
    if (r) items.push({ slug: r.slug, cantidad: this.mult() });
    this.guardando.set(true);
    this.kitError.set('');
    this.tienda.guardarKit({ linea: 'startiot', activo: this.activoId()!, items }).subscribe({
      next: (k) => this.kitCodigo.set(k.codigo),
      error: (e) => {
        this.kitError.set(mensajeError(e));
        this.guardando.set(false);
      },
      complete: () => this.guardando.set(false),
    });
  }
}
