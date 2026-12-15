import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, of, shareReplay, switchMap, tap, timer } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Producto tal como lo publica el feed del CRM (Apps Script, `?action=productos`, hoja ProductosTienda).
 * Es la única fuente del catálogo y de los precios (IOT-CAT-03, 15 dic 2026): antes la tienda leía
 * /api/tienda/productos (Postgres + DropiSync) y el CRM tenía otra lista, con lo que había dos precios.
 */
export interface ProductoFeed {
  id: string;
  origen?: string;
  sku?: string;
  nombre: string;
  categoria: string;
  precio: number;
  /** «BAJO PEDIDO» mientras no haya stock propio: la tienda no promete entrega inmediata. */
  disponibilidad?: string;
  stock?: number | null;
  imagen?: string;
}

export interface Medio {
  tipo: 'foto' | 'depth' | 'glb' | 'splat' | 'poster';
  url: string;
}

export interface Producto {
  slug: string;
  nombre: string;
  descripcion: string;
  /** GPS, ACCESORIO, CAMARA, ACCESO, ALARMA, CORTE (ver CATEGORIAS). */
  categoria: string;
  activos: string[];
  precio: number;
  imagen: string;
  specs: string[];
  compatibles: string[];
  requiere: string[];
  origen?: string;
  sku?: string;
  /** Texto del feed («BAJO PEDIDO»…). */
  disponibilidad: string;
  /** true si no hay stock propio: se compra bajo pedido y la fecha de entrega se confirma después. */
  bajoPedido: boolean;
  instalacion?: string;
  voltaje?: string | null;
  medios: Medio[];
}

export interface Seguimiento {
  codigo: string;
  estado: 'PENDIENTE' | 'PAGADO' | 'DESPACHADO' | 'ENTREGADO' | 'RECHAZADO' | 'CANCELADO';
  nombre: string;
  ciudad: string;
  total: number;
  items: { slug: string; nombre: string; precioUnitario: number; cantidad: number; detalle?: string }[];
  pago: string | null;
  envio: string | null;
  transportadora: string | null;
  guia: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase().trim();

/** Sin foto todavía: la ilustración de su categoría. */
const SVG_CATEGORIA: Record<string, string> = {
  GPS: 'gps', CAMARA: 'camara', TELEPORTERO: 'teleportero', CERRADURA: 'cerradura', ACCESO: 'cerradura', ALARMA: 'alarma',
  SENSOR: 'sensor', IA: 'ia', ACCESORIO: 'accesorio', COMPLEMENTO: 'accesorio', CORTE: 'accesorio', PLATAFORMA: 'mas', MAS: 'mas',
};
export const imagenDe = (categoria: string, imagen?: string | null) => imagen || `/categorias/${SVG_CATEGORIA[categoria] ?? 'mas'}.svg`;

/**
 * Las categorías del CRM son texto libre (30 variantes: «CÁMARAS», «Controles Remotos», «COMBO ELECTROIMÁN»…).
 * Aquí se agrupan en las de la tienda; es presentación, no catálogo: nombre y precio salen tal cual del feed.
 */
const GRUPO_CATEGORIA: [RegExp, string][] = [
  [/^(GPS|RASTREO|GPS RASTREO|DISPOSITIVO DE (RASTREO|SEGUIMIENTO)|CANDADO GPS|COMBO MASCOTA|N\/A)/, 'GPS'],
  [/^(PLATAFORMA|SERVICIO|SIM ?CARD)/, 'PLATAFORMA'],
  [/ELECTROIMAN|CONTROL DE ACCESO|CIERRA PUERTA|CONTROLES REMOTOS|FUENTE DE ALIMENTACION/, 'ACCESO'],
  [/^CAMARA/, 'CAMARA'],
  [/^SEGURIDAD ELECTRONICA/, 'ACCESO'],
  [/^(ACCESORIO|CABLE|BATERIA)/, 'ACCESORIO'],
];
/** Accesorios del CRM que en realidad son de control de acceso (tarjetas, tags, botones de salida, controles). */
const ES_ACCESO = /TARJETA DE PROXIMIDAD|\bTAG\b|BOTON DE SALIDA|CONTROL REMOTO/;

export function categoriaDe(categoriaCrm: string, nombre: string): string {
  const c = sinTildes(categoriaCrm || '');
  const n = sinTildes(nombre || '');
  const g = GRUPO_CATEGORIA.find(([re]) => re.test(c))?.[1] ?? 'MAS';
  return g === 'ACCESORIO' && ES_ACCESO.test(n) ? 'ACCESO' : g;
}

const VEHICULOS = ['carro', 'moto', 'camion', 'flotas'];
const ESPACIOS = ['casa', 'apartamento', 'negocio', 'finca'];

/** Para qué sirve (filtros de la tienda y del configurador). El feed no lo trae: se deduce de categoría y nombre. */
export function activosDe(categoria: string, nombre: string): string[] {
  const n = sinTildes(nombre);
  switch (categoria) {
    case 'GPS':
      if (/MASCOTA|COLLAR|EV ?201/.test(n)) return ['mascotas'];
      if (/CANDADO|JT70/.test(n)) return ['carga'];
      if (/PORTATIL|GL300|BEACON/.test(n)) return ['personas', 'carga'];
      if (/SOLAR/.test(n)) return ['carga', 'flotas', 'finca'];
      return VEHICULOS;
    case 'ACCESORIO':
      return ['carro', 'camion', 'carga', 'flotas'];
    case 'PLATAFORMA':
      return [...VEHICULOS, 'carga', 'personas', 'mascotas'];
    case 'CAMARA':
      return /DASH|VEHICULAR|CABIN|ADAS|JC\d/.test(n) ? ['carro', 'camion', 'flotas'] : ESPACIOS;
    case 'ACCESO':
      return ESPACIOS.filter((e) => e !== 'finca');
    default:
      return [];
  }
}

/**
 * Solo URL absolutas y completas: el feed trae rutas internas de AppSheet («productos2_Images/…») que no se pueden
 * pedir, y enlaces de Drive sin id («…uc?export=view&id=») que se ven como imagen rota.
 */
const urlImagen = (i?: string) => (i && /^https:\/\//.test(i) && !/=$/.test(i.trim()) ? i.trim() : null);

export function desdeFeed(p: ProductoFeed): Producto {
  const categoria = categoriaDe(p.categoria, p.nombre);
  const disponibilidad = (p.disponibilidad || 'BAJO PEDIDO').toUpperCase();
  return {
    slug: p.id.toLowerCase(),
    nombre: p.nombre.trim(),
    descripcion: '',
    categoria,
    activos: activosDe(categoria, p.nombre),
    // El CRM guarda precios con decimales de su fórmula (721067.01): en COP se cobra el peso entero.
    precio: Math.round(Number(p.precio)),
    imagen: imagenDe(categoria, urlImagen(p.imagen)),
    specs: [],
    compatibles: [],
    requiere: [],
    origen: p.origen,
    sku: p.sku,
    disponibilidad,
    bajoPedido: !(typeof p.stock === 'number' && p.stock > 0),
    medios: [],
  };
}

/** Cada cuánto se pregunta al CRM si el catálogo cambió (`?action=catalogoEstado`, barato: solo la versión). */
const REVISAR_MS = 5 * 60_000;

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api`;
  private readonly crm = environment.crmUrl;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** true si la última carga del catálogo falló: las vistas muestran «No pudimos cargar» y Reintentar, nunca productos de respaldo. */
  readonly catalogoCaido = signal(false);
  private readonly recarga$ = new BehaviorSubject<void>(undefined);
  private version: number | null = null;

  // El catálogo y los precios vienen solo del feed público del CRM. Sin respaldo: si falla, lista vacía + catalogoCaido.
  readonly productos$: Observable<Producto[]> = this.recarga$.pipe(
    switchMap(() =>
      this.http.get<{ success: boolean; data?: ProductoFeed[] }>(this.crm, { params: { action: 'productos' } }).pipe(
        map((r) => {
          if (!r?.success || !Array.isArray(r.data)) throw new Error('feed sin datos');
          return r.data.filter((p) => p?.id && p.nombre && Number(p.precio) > 0).map(desdeFeed);
        }),
        tap(() => this.catalogoCaido.set(false)),
        catchError(() => {
          this.catalogoCaido.set(true);
          return of([] as Producto[]);
        }),
      ),
    ),
    shareReplay(1),
  );

  constructor() {
    // El CRM sube la versión al publicar cambios: solo entonces se vuelve a pedir el catálogo.
    if (this.browser) timer(REVISAR_MS, REVISAR_MS).subscribe(() => this.revisarVersion());
  }

  private revisarVersion(): void {
    this.http.get<{ success: boolean; data?: { version: number } }>(this.crm, { params: { action: 'catalogoEstado' } }).subscribe({
      next: (r) => {
        const v = r?.data?.version;
        if (typeof v !== 'number') return;
        if (this.version !== null && v !== this.version) this.recargar();
        this.version = v;
      },
      error: () => {},
    });
  }

  /** Vuelve a pedir el catálogo (botón «Reintentar»). */
  recargar(): void {
    this.recarga$.next();
  }

  /** Ficha: sale del mismo feed (el CRM no tiene un endpoint por producto). */
  producto(slug: string): Observable<Producto | null> {
    const s = slug.toLowerCase();
    return this.productos$.pipe(map((l) => l.find((p) => p.slug === s) ?? null));
  }

  seguimiento(codigo: string): Observable<Seguimiento> {
    return this.http.get<Seguimiento>(`${this.api}/pedidos/${encodeURIComponent(codigo)}`);
  }

  /** Pedidos hechos con la sesión actual (requiere JWT). */
  misPedidos(): Observable<Seguimiento[]> {
    return this.http.get<Seguimiento[]>(`${this.api}/cuenta/pedidos`);
  }
}

/** Mensaje legible de un error de la API ({error, campos}). */
export function mensajeError(e: unknown): string {
  const err = (e as { error?: { error?: string; campos?: Record<string, string> } })?.error;
  if (err?.campos) return Object.entries(err.campos).map(([k, v]) => `${k}: ${v}`).join(' · ');
  return err?.error ?? 'No fue posible conectar con el servidor. Intenta de nuevo.';
}
