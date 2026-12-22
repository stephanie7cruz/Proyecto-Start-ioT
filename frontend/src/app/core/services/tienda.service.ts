import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, TransferState, computed, inject, makeStateKey, signal } from '@angular/core';
import { BehaviorSubject, Observable, catchError, forkJoin, map, of, shareReplay, switchMap, tap, throwError, timer } from 'rxjs';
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
  descripcion?: string;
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
  /** Unidades informadas por el CRM; null = bajo pedido, sin límite (el carrito no deja pedir más de esto). */
  stock?: number | null;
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

/**
 * Nombres del maestro en MAYÚSCULAS → oración, conservando siglas y referencias. Solo cambia mayúsculas: no corrige
 * ortografía ni traduce («pltaforma», «annual» se arreglan en el CRM). Se aplica en desdeFeed para que la tienda,
 * el kit, el carrito y el mensaje de WhatsApp muestren el mismo nombre: antes el kit lo normalizaba y el carrito no,
 * y parecían productos distintos (prueba de usuario de QE, 2026-12-15).
 */
export function nombreVisible(n: string): string {
  if (!n || n !== n.toUpperCase()) return n;
  const siglas = /^(GPS|NVR|DVR|HD|RFID|IP|WIFI|LED|SOS|GSM|USB|4G|2K|OBD|LTE|BLE|ADAS|PIR|AI|IA)$/;
  const partes = n.split(' ');
  return partes
    .map((p, i) => {
      // Se conservan siglas, códigos con números (A050, GF07, 64GB, 7") y unidades tras un número (12 V, 2 A).
      if (siglas.test(p) || /\d/.test(p) || (p.length <= 2 && i > 0 && /\d$/.test(partes[i - 1]))) return p;
      const m = p.toLowerCase();
      return i === 0 ? m.charAt(0).toUpperCase() + m.slice(1) : m;
    })
    .join(' ');
}

export function desdeFeed(p: ProductoFeed): Producto {
  const categoria = categoriaDe(p.categoria, p.nombre);
  const disponibilidad = (p.disponibilidad || 'BAJO PEDIDO').toUpperCase();
  return {
    slug: p.id.trim().toLowerCase(),
    nombre: nombreVisible(p.nombre.trim()),
    // El feed v27 no trae descripción; si el CRM la agrega, la ficha la muestra sin más cambios.
    descripcion: (p.descripcion ?? '').trim(),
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
    stock: typeof p.stock === 'number' ? p.stock : null,
    medios: [],
  };
}

/** Cada cuánto se pregunta al CRM si el catálogo cambió (`?action=catalogoEstado`, barato: solo la versión). */
const REVISAR_MS = 5 * 60_000;

/**
 * Caché del feed en el servidor (SSR). El Apps Script tarda de 3 a 7 s y antes se pedía en CADA render: la página
 * esperaba al CRM antes de responder y, con tráfico, se acercaba al límite de ejecuciones simultáneas de Apps Script.
 * Es de módulo (no del servicio, que en SSR vive una petición) para que todas las peticiones del proceso la compartan.
 * Solo guarda lo que publicó el CRM: nunca hay productos de respaldo inventados.
 */
interface CacheFeed {
  data: ProductoFeed[];
  /** `catalogoEstado.version` al descargar (null si no se pudo leer). */
  version: number | null;
  /** Cuándo se descargó: pasado CACHE_TTL_MS ya no está vigente y se descarga de nuevo. */
  en: number;
  /** Última vez que se preguntó la versión. */
  revisado: number;
}
let cacheFeed: CacheFeed | null = null;
/** Respaldo: aunque la versión no cambie (hoy el CRM la deja en 0), a los 5 min se vuelve a descargar. */
export const CACHE_TTL_MS = 5 * 60_000;
/** La versión (otra llamada al Apps Script) se pregunta como mucho una vez por minuto, no en cada render. */
export const CACHE_REVALIDAR_MS = 60_000;
/** Solo para pruebas. */
export const reiniciarCacheFeed = () => (cacheFeed = null);

/** Catálogo que el servidor deja en la página para que el navegador no lo pida otra vez al hidratar. */
const FEED_KEY = makeStateKey<ProductoFeed[]>('catalogo-feed');

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api`;
  private readonly crm = environment.crmUrl;
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly estado = inject(TransferState);

  /** true si la última carga del catálogo falló: las vistas muestran «No pudimos cargar» y Reintentar, nunca productos de respaldo. */
  readonly estadoCatalogo = signal<'cargando' | 'listo' | 'error'>('cargando');
  readonly catalogoCaido = computed(() => this.estadoCatalogo() === 'error');
  private readonly recarga$ = new BehaviorSubject<void>(undefined);
  private version: number | null = null;

  // El catálogo y los precios vienen solo del feed público del CRM. Sin respaldo: si falla, lista vacía + catalogoCaido.
  readonly productos$: Observable<Producto[]> = this.recarga$.pipe(
    tap(() => this.estadoCatalogo.set('cargando')),
    switchMap(() =>
      this.feed().pipe(
        map((l) => l.map(desdeFeed)),
        tap(() => this.estadoCatalogo.set('listo')),
        catchError(() => {
          this.estadoCatalogo.set('error');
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

  /** Productos crudos del feed: en el servidor, con caché; en el navegador, primero lo que dejó el servidor. */
  private feed(): Observable<ProductoFeed[]> {
    if (!this.browser) return this.feedServidor().pipe(tap((l) => this.estado.set(FEED_KEY, l)));
    const delServidor = this.estado.get(FEED_KEY, null);
    if (delServidor) {
      // Una sola vez: «Reintentar» y los cambios de versión sí van al CRM.
      this.estado.remove(FEED_KEY);
      return of(delServidor);
    }
    return this.descargar();
  }

  private descargar(): Observable<ProductoFeed[]> {
    return this.http.get<{ success: boolean; data?: ProductoFeed[] }>(this.crm, { params: { action: 'productos' } }).pipe(
      map((r) => {
        if (!r?.success || !Array.isArray(r.data)) throw new Error('feed sin datos');
        // Mismas reglas que el cobro (Precios.java): precio entero > 0, no AGOTADO y sin ids repetidos
        // (con un id repetido la ficha mostraría una fila y el servidor cobraría otra).
        const veces = new Map<string, number>();
        r.data.forEach((p) => p?.id?.trim() && veces.set(p.id.trim().toLowerCase(), (veces.get(p.id.trim().toLowerCase()) ?? 0) + 1));
        return r.data.filter(
          (p) =>
            p?.id?.trim() &&
            p.nombre &&
            Number.isFinite(p.precio) && Math.round(p.precio) > 0 &&
            (p.disponibilidad ?? '').trim().toUpperCase() !== 'AGOTADO' &&
            // 0 unidades informadas: agotado aunque no venga marcado AGOTADO (decisión de Cristian, 2026-12-21).
            (p.stock == null || (Number.isInteger(p.stock) && p.stock > 0 && p.stock <= 2147483647)) &&
            veces.get(p.id.trim().toLowerCase()) === 1,
        );
      }),
    );
  }

  private leerVersion(): Observable<number | null> {
    return this.http.get<{ success: boolean; data?: { version: number } }>(this.crm, { params: { action: 'catalogoEstado' } }).pipe(
      map((r) => (typeof r?.data?.version === 'number' ? r.data.version : null)),
    );
  }

  /**
   * SSR: vigente (menos de CACHE_TTL_MS) y revisado hace poco → caché sin llamar al CRM. Vigente pero sin revisar →
   * se pregunta la versión: igual → caché; distinta → se descarga. Si el CRM falla y el caché sigue vigente, se sirve
   * el caché; sin caché vigente, el error llega a la vista («No pudimos cargar»).
   */
  private feedServidor(): Observable<ProductoFeed[]> {
    const ahora = Date.now();
    const c = cacheFeed && ahora - cacheFeed.en < CACHE_TTL_MS ? cacheFeed : null;
    const descargarYGuardar = () =>
      forkJoin({ data: this.descargar(), version: this.leerVersion().pipe(catchError(() => of(null))) }).pipe(
        map(({ data, version }) => {
          cacheFeed = { data, version, en: ahora, revisado: ahora };
          return data;
        }),
        catchError((e) => (c ? of(c.data) : throwError(() => e))),
      );
    if (!c) return descargarYGuardar();
    if (ahora - c.revisado < CACHE_REVALIDAR_MS) return of(c.data);
    return this.leerVersion().pipe(
      catchError(() => of(c.version)),
      switchMap((v) => {
        if (v === c.version) {
          c.revisado = ahora;
          return of(c.data);
        }
        return descargarYGuardar();
      }),
    );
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
