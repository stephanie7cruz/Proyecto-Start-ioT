import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface CrmLeadPayload {
  empresa: string;
  contacto: string;
  email: string;
  telefono?: string;
  paginaWeb?: string;
  linkedin?: string;
  solicitud?: string;
  origenLead?: string;
  userId?: string;
  direccion?: string;
  pais?: string;
  ciudad?: string;
  presupuestoEstimado?: number | null;
  estimacion?: number | null;
  industria?: string;
  objetivos?: string[];
  yaContratoAntes?: string;
  proyectoRelacionado?: string;
  productos?: {
    nombre: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
    categoria?: string;
    idCatalogo?: string;
  }[];
  resumenCotizacion?: {
    subtotal: number;
    costoImplementacion: number;
    iva: number;
    total: number;
  };
}

export interface CrmLeadResponse {
  success: boolean;
  id?: string;
  message?: string;
  error?: string;
}

export interface CrmNegocio {
  id: string;
  etapa: string;
  datos: any;
}

export interface CrmNegociosResponse {
  success: boolean;
  data?: CrmNegocio[];
  error?: string;
}

/** Respuesta de POST /api/registros (AgentWallet: referido con código; DriveFlow: lista de espera). */
export interface RegistroOut {
  codigo: string;
  linea: 'agentwallet' | 'driveflow';
  tipo: 'referido' | 'lista_espera';
  nuevo: boolean;
  codigoReferido?: string;
  url?: string;
}

@Injectable({ providedIn: 'root' })
export class CrmService {
  private readonly baseUrl = `${environment.apiUrl}/api`;

  constructor(private http: HttpClient) {}

  /** Registro de una línea que no se vende en el portal; el backend lo pasa al CRM por la cola. */
  registrar(body: { linea: 'agentwallet' | 'driveflow'; nombre: string; email: string; telefono?: string; aceptaDatos: boolean }): Observable<RegistroOut> {
    return this.http.post<RegistroOut>(`${this.baseUrl}/registros`, body);
  }

  createLead(payload: CrmLeadPayload): Observable<CrmLeadResponse> {
    // La apiKey del CRM la agrega el backend; el navegador no la conoce
    const body = JSON.stringify(payload);

    console.log('[CrmService] POST payload:', body);
    console.log('[CrmService] URL:', `${this.baseUrl}/leads`);

    return this.http.post(`${this.baseUrl}/leads`, body, {
      headers: { 'Content-Type': 'application/json' },
      responseType: 'text'
    }).pipe(
      tap(res => console.log('[CrmService] Response:', res)),
      map(res => {
        try {
          return JSON.parse(res) as CrmLeadResponse;
        } catch {
          return { success: false, error: 'Respuesta inválida del servidor.' };
        }
      }),
      catchError(err => {
        console.error('[CrmService] Error creating lead:', err);
        return throwError(() => ({
          success: false,
          error: err.error || err.message || 'Error de conexión con el CRM.'
        }));
      })
    );
  }

  getNegocios(filtros?: {
    etapa?: string;
    busq?: string;
    owner?: string;
    lead_estado?: string;
  }): Observable<CrmNegociosResponse> {
    let params = new HttpParams();
    if (filtros) {
      Object.entries(filtros).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params = params.set(key, String(value));
        }
      });
    }

    return this.http.get<CrmNegociosResponse>(`${this.baseUrl}/negocios`, { params }).pipe(
      catchError(err => {
        console.error('[CrmService] Error fetching negocios:', err);
        return throwError(() => ({
          success: false,
          error: err.error?.error || err.message || 'Error al cargar los datos.'
        }));
      })
    );
  }
}
