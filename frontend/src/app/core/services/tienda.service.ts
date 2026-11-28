import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable, catchError, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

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
  /** Texto de cómo se conecta y voltaje: los calcula el backend. */
  instalacion?: string;
  voltaje?: string | null;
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
  instalacion?: string;
  voltaje?: string | null;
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
    instalacion: p.instalacion,
    voltaje: p.voltaje,
    medios,
  };
}

@Injectable({ providedIn: 'root' })
export class TiendaService {
  private readonly http = inject(HttpClient);
  private readonly api = `${environment.apiUrl}/api`;

  /** true si la última carga del catálogo falló: las vistas muestran «No pudimos cargar» y Reintentar, no una tienda vacía. */
  readonly catalogoCaido = signal(false);
  private readonly recarga$ = new BehaviorSubject<void>(undefined);

  // El catálogo y los precios vienen solo de la API (base de datos).
  readonly productos$: Observable<Producto[]> = this.recarga$.pipe(
    switchMap(() =>
      this.http.get<ProductoApi[]>(`${this.api}/tienda/productos`).pipe(
        map((l) => l.map((p) => desdeApi(p))),
        tap(() => this.catalogoCaido.set(false)),
        catchError(() => {
          this.catalogoCaido.set(true);
          return of([] as Producto[]);
        }),
      ),
    ),
    shareReplay(1),
  );

  /** Vuelve a pedir el catálogo (botón «Reintentar»). */
  recargar(): void {
    this.recarga$.next();
  }

  producto(slug: string): Observable<Producto | null> {
    return this.http.get<{ producto: ProductoApi; medios: Medio[] }>(`${this.api}/tienda/productos/${encodeURIComponent(slug)}`).pipe(
      map((r) => desdeApi(r.producto, r.medios)),
      catchError(() => of(null)),
    );
  }

  /** Dirección y documento del último pedido de la cuenta ({} si no hay). */
  ultimaDireccion(): Observable<Partial<CheckoutIn['direccion']> & { documento?: string }> {
    return this.http.get<Partial<CheckoutIn['direccion']> & { documento?: string }>(`${this.api}/cuenta/direccion`).pipe(catchError(() => of({})));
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
