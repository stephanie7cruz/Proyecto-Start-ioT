import { NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CopPipe, UiButton, UiCard, UiChip, UiIcon, UiIconButton, UiToggle } from '../../shared/ui';
import {
  ACTIVOS,
  Activo,
  ActivoId,
  CATALOGO,
  Dispositivo,
  PLANES,
  SUSCRIPCIONES,
  Zona,
  cld,
  definirPlan,
  esCompatible,
  instalacion,
  voltaje,
} from './configurador.data';

type EstadoZona = 'elegida' | 'disponible' | 'bloqueada';

/**
 * Configurador "Arma tu kit": la experiencia del legacy (vehículo con puntos de instalación,
 * accesorios compatibles, plan según los GPS) rehecha para ser directa y fluida.
 */
@Component({
  selector: 'app-personaliza',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgOptimizedImage, RouterLink, CopPipe, UiButton, UiCard, UiChip, UiIcon, UiIconButton, UiToggle],
  templateUrl: './personaliza.html',
})
export class Personaliza {
  private readonly router = inject(Router);
  protected readonly cart = inject(CartService);

  /** ?activo=moto (enlazado por withComponentInputBinding). */
  readonly activo = input<string>();

  protected readonly activos = ACTIVOS;
  protected readonly suscripciones = SUSCRIPCIONES;
  protected readonly cld = cld;
  protected readonly instalacion = instalacion;
  protected readonly voltaje = voltaje;

  protected readonly activoId = signal<ActivoId>('carro');
  /** Elección por activo: cambiar de carro a moto no borra lo armado. */
  private readonly seleccion = signal<Partial<Record<ActivoId, string[]>>>({});
  protected readonly zonaId = signal('rastreador');
  protected readonly ficha = signal<string | null>(null);
  protected readonly vehiculos = signal(1);
  protected readonly rastreo = signal(true);
  protected readonly meses = signal(3);
  protected readonly verAlertas = signal(false);
  protected readonly agregado = signal(false);

  protected readonly cfg = computed<Activo>(() => ACTIVOS.find((a) => a.id === this.activoId())!);
  protected readonly zona = computed<Zona>(() => this.cfg().zonas.find((z) => z.id === this.zonaId()) ?? this.cfg().zonas[0]);
  protected readonly elegidos = computed<Dispositivo[]>(() =>
    (this.seleccion()[this.activoId()] ?? []).map((id) => CATALOGO[id]),
  );
  protected readonly rastreadores = computed(() => this.elegidos().filter((d) => d.categoria === 'GPS'));
  protected readonly opciones = computed(() => this.zona().dispositivos.map((id) => CATALOGO[id]));
  protected readonly siguiente = computed(() => {
    const zonas = this.cfg().zonas;
    const i = zonas.indexOf(this.zona());
    return zonas.length > 1 ? zonas[(i + 1) % zonas.length] : null;
  });

  protected readonly gpsPorVehiculo = computed(() => this.rastreadores().length);
  protected readonly totalGps = computed(() => this.gpsPorVehiculo() * this.vehiculos());
  protected readonly planId = computed(() => definirPlan(this.totalGps(), this.activoId()));
  protected readonly plan = computed(() => PLANES[this.planId()]);
  protected readonly conPlan = computed(() => this.rastreo() && this.totalGps() > 0);
  protected readonly mensual = computed(() => (this.conPlan() ? this.plan().mensual * this.totalGps() : 0));
  protected readonly costoPlan = computed(() => this.mensual() * this.meses());
  protected readonly costoEquipos = computed(
    () => this.elegidos().reduce((t, d) => t + d.precio, 0) * this.vehiculos(),
  );
  protected readonly total = computed(() => this.costoEquipos() + this.costoPlan());

  constructor() {
    effect(() => {
      const a = this.activo();
      if (a && ACTIVOS.some((x) => x.id === a)) this.cambiarActivo(a as ActivoId, false);
    });
  }

  protected cambiarActivo(id: ActivoId, actualizarUrl = true): void {
    if (id === this.activoId() && !actualizarUrl) return;
    this.activoId.set(id);
    this.zonaId.set('rastreador');
    this.ficha.set(null);
    this.agregado.set(false);
    if (actualizarUrl) {
      this.router.navigate([], { queryParams: { activo: id }, replaceUrl: true, preserveFragment: false });
    }
  }

  protected verZona(z: Zona): void {
    this.zonaId.set(z.id);
    this.ficha.set(null);
  }

  protected estado(z: Zona): EstadoZona {
    const ids = this.seleccion()[this.activoId()] ?? [];
    if (z.dispositivos.some((id) => ids.includes(id))) return 'elegida';
    return z.requiereRastreador && this.rastreadores().length === 0 ? 'bloqueada' : 'disponible';
  }

  protected elegidosEn(z: Zona): Dispositivo[] {
    return this.elegidos().filter((d) => z.dispositivos.includes(d.id));
  }

  protected estaElegido(d: Dispositivo): boolean {
    return (this.seleccion()[this.activoId()] ?? []).includes(d.id);
  }

  protected compatible(d: Dispositivo): boolean {
    return esCompatible(d, this.rastreadores());
  }

  /** Nombres de los equipos de este activo con los que funciona. */
  protected funcionaCon(d: Dispositivo): string {
    const delActivo = new Set(this.cfg().zonas.flatMap((z) => z.dispositivos));
    return d.compatibles.filter((id) => delActivo.has(id)).map((id) => CATALOGO[id].nombre).join(', ');
  }

  protected zonaDe(d: Dispositivo): Zona | undefined {
    return this.cfg().zonas.find((z) => z.dispositivos.includes(d.id));
  }

  protected toggle(d: Dispositivo): void {
    const zona = this.zonaDe(d);
    if (!zona) return;
    this.agregado.set(false);
    this.seleccion.update((s) => {
      const actual = s[this.activoId()] ?? [];
      let nueva: string[];
      if (actual.includes(d.id)) nueva = actual.filter((id) => id !== d.id);
      else if (zona.multiple) nueva = [...actual, d.id];
      else nueva = [...actual.filter((id) => !zona.dispositivos.includes(id)), d.id];
      // Sin rastreador compatible, los accesorios que dependen de él salen del kit.
      const gps = nueva.map((id) => CATALOGO[id]).filter((x) => x.categoria === 'GPS');
      nueva = nueva.filter((id) => esCompatible(CATALOGO[id], gps));
      return { ...s, [this.activoId()]: nueva };
    });
  }

  protected cambiarVehiculos(delta: number): void {
    this.vehiculos.update((v) => Math.min(99, Math.max(1, v + delta)));
  }

  protected agregarAlCarrito(): void {
    const activo = this.cfg();
    for (const d of this.elegidos()) {
      this.cart.add(
        { slug: d.id, nombre: d.nombre, precio: d.precio, imagen: d.imagen, detalle: `Kit ${activo.nombre} · ${this.zonaDe(d)?.ubicacion ?? ''}` },
        this.vehiculos(),
      );
    }
    if (this.conPlan()) {
      const etiqueta = SUSCRIPCIONES.find((s) => s.meses === this.meses())?.label ?? '';
      this.cart.add({
        slug: `plan-${this.planId()}-${activo.id}-${this.meses()}`,
        nombre: `Plan ${this.plan().nombre} · ${etiqueta}`,
        // Precio por equipo GPS; cantidad = equipos. El backend recalcula con la misma tabla (Precios.java).
        precio: this.plan().mensual * this.meses(),
        imagen: '',
        detalle: `Rastreo en tiempo real · ${activo.nombre}`,
      }, this.totalGps());
    }
    this.agregado.set(true);
  }

  protected nuevoKit(): void {
    this.seleccion.update((s) => ({ ...s, [this.activoId()]: [] }));
    this.vehiculos.set(1);
    this.zonaId.set('rastreador');
    this.ficha.set(null);
    this.agregado.set(false);
  }
}
