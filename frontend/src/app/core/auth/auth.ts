import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../../environments/environment';

const KEY = 'siot-sesion';

interface Sesion {
  token: string;
  rol: string;
  nombre?: string;
  telefono?: string;
}

/** Sesión JWT del backend. Se guarda en sessionStorage: se cierra con la pestaña. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly http = inject(HttpClient);
  private readonly sesion = signal<Sesion | null>(this.leer());

  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly esAdmin = computed(() => this.sesion()?.rol === 'ADMIN' && !this.vencido(this.sesion()!.token));
  readonly nombre = computed(() => this.sesion()?.nombre ?? '');
  readonly telefono = computed(() => this.sesion()?.telefono ?? '');
  /** Cualquier sesión vigente (cliente o admin). */
  readonly activa = computed(() => !!this.sesion() && !this.vencido(this.sesion()!.token));
  /** Correo de la sesión (subject del JWT). */
  readonly correo = computed(() => {
    const t = this.sesion()?.token;
    try {
      return t ? (JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub as string) : '';
    } catch {
      return '';
    }
  });

  /** Las altas solo se piden con la casilla de autorización marcada. */
  solicitarAlta(correo: string) {
    return this.http.post<{ estado: string }>(`${environment.apiUrl}/usuarios/crear`, { correo, aceptaDatos: true });
  }

  verificarAlta(correo: string, codigo: string) {
    return this.http.post<{ permiso?: string; estado?: string }>(
      `${environment.apiUrl}/usuarios/verificar`, { correo, codigo });
  }

  registrar(permiso: string, nombre: string, correo: string, contrasena: string, telefono: string) {
    const datos = { nombre, correo, contrasena, telefono, aceptaDatos: true };
    return (permiso === 'directo'
      ? this.http.post<Sesion>(`${environment.apiUrl}/usuarios/crear`, datos)
      : this.http.post<Sesion>(`${environment.apiUrl}/usuarios/completar`, { ...datos, permiso }))
      .pipe(tap((s) => this.guardar({ ...s, nombre, telefono })));
  }

  login(correo: string, contrasena: string) {
    return this.http.post<Sesion>(`${environment.apiUrl}/usuarios/login`, { correo, contrasena }).pipe(tap((s) => this.guardar(s)));
  }

  salir(): void {
    this.guardar(null);
  }

  private vencido(token: string): boolean {
    try {
      const exp = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp as number;
      return exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

  private guardar(s: Sesion | null): void {
    this.sesion.set(s);
    if (!this.browser) return;
    try {
      if (s) sessionStorage.setItem(KEY, JSON.stringify(s));
      else sessionStorage.removeItem(KEY);
    } catch {}
  }

  private leer(): Sesion | null {
    if (!this.browser) return null;
    try {
      return JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    } catch {
      return null;
    }
  }
}

/** Agrega el JWT solo a las peticiones hacia nuestro backend; un 401 cierra la sesión. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  if (!token || !req.url.startsWith(environment.apiUrl)) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    tap({ error: (e) => e?.status === 401 && auth.salir() }),
  );
};

/** Pagar y seguir pedidos exige sesión: sin ella va a /cuenta y regresa aquí al ingresar o crear la cuenta. */
export const clienteGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.activa()) return true;
  return inject(Router).createUrlTree(['/cuenta'], { queryParams: { volver: state.url } });
};

export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.esAdmin()) return true;
  return inject(Router).createUrlTree(['/admin/ingresar'], { queryParams: { volver: state.url } });
};
