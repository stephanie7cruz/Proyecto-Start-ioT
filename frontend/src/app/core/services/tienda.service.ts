import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CATALOGO, CATALOGO_ESPACIOS, Dispositivo, REQUIERE_LEGACY } from '../../features/personaliza/configurador.data';

/** Producto tal como lo entrega GET /api/tienda/productos. */
export interface ProductoApi {
  id: number;
  slug: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  activos: string;
  precio: number;
  imagen: string;
  specs: string;
  compatibles: string;
  requiere?: string;
  origen?: string;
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
  medios: Medio[];
}

export interface CheckoutIn {
  cliente: { nombre: string; email: string; telefono: string; documento?: string };
  direccion: { departamento: string; ciudad: string; linea1: string; linea2?: string; notas?: string };
  items: { slug: string; cantidad: number; detalle?: string }[];
  aceptaTerminos: boolean;
  origen?: string;
}

export interface CheckoutOut {
  codigo: string;
  total: number;
  checkoutUrl: string | null;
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

const csv = (s: string | null | undefined) => (s ? s.split(',').map((v) => v.trim()).filter(Boolean) : []);

/** Sin foto todavía (favoritos de Dropi antes del primer DropiSync): la ilustración de su categoría. */
const SVG_CATEGORIA: Record<string, string> = {
  GPS: 'gps', CAMARA: 'camara', TELEPORTERO: 'teleportero', CERRADURA: 'cerradura', ACCESO: 'cerradura', ALARMA: 'alarma',
  SENSOR: 'sensor', IA: 'ia', ACCESORIO: 'accesorio', COMPLEMENTO: 'accesorio', CORTE: 'accesorio', MAS: 'mas',
};
export const imagenDe = (categoria: string, imagen?: string | null) => imagen || `/categorias/${SVG_CATEGORIA[categoria] ?? 'mas'}.svg`;

function desdeApi(p: ProductoApi, medios: Medio[] = []): Producto {
  const categoria = (p.categoria || 'ACCESORIO').toUpperCase();
  return {
    slug: p.slug,
    nombre: p.nombre,
    descripcion: p.descripcion,
    categoria,
    activos: csv(p.activos),
    precio: Number(p.precio),
    imagen: imagenDe(categoria, p.imagen),
    specs: csv(p.specs),
    compatibles: csv(p.compatibles),
    requiere: csv(p.requiere),
    origen: p.origen,
    medios,
  };
}

function desdeLocal(d: Dispositivo): Producto {
  const slug = d.id.toLowerCase();
  return { ...d, slug, compatibles: d.compatibles.map((c) => c.toLowerCase()), requiere: REQUIERE_LEGACY[slug] ?? [], medios: [] };
}

/** Catálogo local (mismas migraciones V2, V3 y V8) para el prerender y si la API no responde. */
export const CATALOGO_LOCAL: Producto[] = [
  ...Object.values(CATALOGO).map(desdeLocal),
  ...CATALOGO_ESPACIOS.map((e) => ({ ...e, medios: [] })),
];

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api`;

  // ponytail: si la API falla se muestra el catálogo local; el checkout siempre revalida precios en el servidor.
  readonly productos$: Observable<Producto[]> = this.http.get<ProductoApi[]>(`${this.api}/tienda/productos`).pipe(
    map((l) => l.map((p) => desdeApi(p))),
    catchError(() => of(CATALOGO_LOCAL)),
    shareReplay(1),
  );

  producto(slug: string): Observable<Producto | null> {
    return this.http.get<{ producto: ProductoApi; medios: Medio[] }>(`${this.api}/tienda/productos/${encodeURIComponent(slug)}`).pipe(
      map((r) => desdeApi(r.producto, r.medios)),
      catchError(() => of(CATALOGO_LOCAL.find((p) => p.slug === slug.toLowerCase()) ?? null)),
    );
  }

  crearPedido(body: CheckoutIn): Observable<CheckoutOut> {
    return this.http.post<CheckoutOut>(`${this.api}/pedidos`, body);
  }

  /** Volver a pagar un pedido pendiente o rechazado sin crear otro. */
  reintentarPago(codigo: string): Observable<CheckoutOut> {
    return this.http.post<CheckoutOut>(`${this.api}/pedidos/${encodeURIComponent(codigo)}/pago`, {});
  }

  seguimiento(codigo: string): Observable<Seguimiento> {
    return this.http.get<Seguimiento>(`${this.api}/pedidos/${encodeURIComponent(codigo)}`);
  }

  /** Pedidos hechos con la sesión actual (requiere JWT). */
  misPedidos(): Observable<Seguimiento[]> {
    return this.http.get<Seguimiento[]>(`${this.api}/cuenta/pedidos`);
  }

  guardarKit(body: { linea: string; activo: string; items: { slug: string; cantidad: number }[]; email?: string }) {
    return this.http.post<{ codigo: string; total: number }>(`${this.api}/kits`, body);
  }
}

/** Mensaje legible de un error de la API ({error, campos}). */
export function mensajeError(e: unknown): string {
  const err = (e as { error?: { error?: string; campos?: Record<string, string> } })?.error;
  if (err?.campos) return Object.entries(err.campos).map(([k, v]) => `${k}: ${v}`).join(' · ');
  return err?.error ?? 'No fue posible conectar con el servidor. Intenta de nuevo.';
}
