import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface Product {
  id: number;
  idCatalogo?: string;
  name: string;
  category: string;
  price: number;
  setupFee?: number;
  monthlyFee?: number;
  rating: number;
  description: string;
  longDescription?: string;
  image: string;
  badge?: string;
  isSubscription?: boolean;
  benefits?: string[];
  flowSteps?: { title: string; desc: string }[];
  deliverables?: string[];
  metrics?: { label: string; value: string }[];
  enPromocion?: boolean;
  precioOriginal?: number;
  descuentoPct?: number;
}

export interface ProductCombo {
  id: string;
  nombre: string;
  productoIds: string[];
  precioOriginal: number;
  precioCombo: number;
  descuentoPct: number;
}

export interface CatalogoResponse {
  success: boolean;
  data?: Product[];
  combos?: ProductCombo[];
  error?: string;
}

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly baseUrl = environment.crmWebAppUrl;

  constructor(private http: HttpClient) {}

  getProductosPublicados(): Observable<CatalogoResponse> {
    const params = new HttpParams().set('action', 'listarProductosPublicados');

    return this.http.get<CatalogoResponse>(this.baseUrl, { params }).pipe(
      catchError(err => {
        console.error('[ProductsService] Error fetching catálogo:', err);
        return throwError(() => ({
          success: false,
          error: err.error?.error || err.message || 'Error al cargar el catálogo.'
        }));
      })
    );
  }
}
