import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth';
import { Seguimiento, TiendaService, mensajeError } from '../../core/services/tienda.service';
import { AutorizaDatos } from '../../shared/autoriza-datos';
import { CopPipe, UiButton, UiCard, UiEmptyState, UiField, UiIcon, UiInput, UiSegmented, UiSkeleton, UiStatusPill } from '../../shared/ui';
import type { Tone } from '../../shared/ui';

const ESTADOS: Record<Seguimiento['estado'], { label: string; tone: Tone }> = {
  PENDIENTE: { label: 'Esperando pago', tone: 'warning' },
  PAGADO: { label: 'Pago confirmado', tone: 'info' },
  DESPACHADO: { label: 'En camino', tone: 'highlight' },
  ENTREGADO: { label: 'Entregado', tone: 'success' },
  RECHAZADO: { label: 'Pago rechazado', tone: 'danger' },
  CANCELADO: { label: 'Cancelado', tone: 'danger' },
};

/**
 * /cuenta — el cliente ingresa o crea su cuenta y ve sus pedidos con el estado de pago y envío.
 * Pagar exige sesión, así que aquí están todos los pedidos de la cuenta.
 */
@Component({
  selector: 'app-cuenta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AutorizaDatos, DatePipe, ReactiveFormsModule, RouterLink, CopPipe, UiButton, UiCard, UiEmptyState, UiField, UiIcon, UiInput, UiSegmented, UiSkeleton, UiStatusPill],
  template: `
    <div class="page-container flex max-w-4xl flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      @if (!auth.activa()) {
        <div class="mx-auto flex w-full max-w-md flex-col gap-space-lg">
          <div class="text-center">
            @if (vaAPagar()) {
              <h1 class="text-headline-xl-mobile text-fg md:text-headline-xl">Un paso antes de pagar</h1>
              <p class="mt-space-xs text-body-md text-fg-muted">Ingresa o crea tu cuenta. Así tu pedido queda a tu nombre y sigues su envío desde aquí.</p>
            } @else {
              <h1 class="text-headline-xl-mobile text-fg md:text-headline-xl">Mi cuenta</h1>
              <p class="mt-space-xs text-body-md text-fg-muted">Ingresa para ver tus pedidos y en qué van.</p>
            }
          </div>
          <ui-segmented
            class="self-center"
            label="Ingresar o crear cuenta"
            [items]="[{ value: 'ingresar', label: 'Ingresar' }, { value: 'crear', label: 'Crear cuenta' }]"
            [value]="modo()" (valueChange)="cambiarModo($event)"
          />
          <ui-card padding="lg">
            <form [formGroup]="form" (ngSubmit)="enviar()" class="flex flex-col gap-space-md" novalidate>
              @if (modo() === 'crear' && permiso()) {
                <ui-field for="c-nombre" label="Nombre" required>
                  <input uiInput id="c-nombre" formControlName="nombre" autocomplete="name" />
                </ui-field>
              }
              <ui-field for="c-correo" label="Correo" required>
                <input uiInput id="c-correo" [readOnly]="solicitado()" type="email" formControlName="correo" autocomplete="email" />
              </ui-field>
              @if (modo() === 'crear' && permiso()) {
                <ui-field for="c-tel" label="Celular">
                  <input uiInput id="c-tel" type="tel" formControlName="telefono" autocomplete="tel" />
                </ui-field>
              }
              @if (modo() === 'crear' && !solicitado()) {
                <app-autoriza-datos [control]="form.controls.aceptaDatos" />
              }
              @if (solicitado() && !permiso()) {
                <ui-field for="c-codigo" label="Código del correo" required hint="Pega el código antes de 10 minutos.">
                  <input uiInput id="c-codigo" formControlName="codigo" autocomplete="one-time-code" />
                </ui-field>
              }
              @if (solicitado()) {
                <button type="button" [disabled]="enviando()" (click)="cambiarModo('crear')">Usar otro correo o solicitar otro código</button>
              }
              @if (modo() === 'ingresar' || permiso()) {
              <ui-field for="c-clave" label="Contraseña" required [hint]="modo() === 'crear' ? 'Mínimo 10 caracteres.' : ''">
                <input
                  uiInput
                  id="c-clave"
                  type="password"
                  formControlName="contrasena"
                  [attr.autocomplete]="modo() === 'crear' ? 'new-password' : 'current-password'"
                />
              </ui-field>
              }
              @if (error()) {
                <p role="alert" class="text-body-sm text-danger">{{ error() }}</p>
              }
              <button uiButton type="submit" block [disabled]="enviando()">
                {{ modo() === 'ingresar' ? 'Ingresar' : permiso() ? 'Crear cuenta' : solicitado() ? 'Verificar código' : 'Enviar código' }}
              </button>
            </form>
          </ui-card>
          <p class="flex items-center justify-center gap-space-xs text-center text-body-sm text-fg-muted">
            <ui-icon name="lock" [size]="16" />Tus datos viajan cifrados y solo los usamos para tus pedidos.
          </p>
        </div>
      } @else {
        <div class="flex flex-wrap items-end justify-between gap-space-sm">
          <div>
            <h1 class="text-headline-xl-mobile text-fg md:text-headline-xl">Hola{{ auth.nombre() ? ', ' + auth.nombre() : '' }}</h1>
            <p class="mt-space-xs text-body-md text-fg-muted">{{ auth.correo() }}</p>
          </div>
          <button uiButton variant="outline" type="button" (click)="auth.salir()"><ui-icon name="logout" [size]="18" />Salir</button>
        </div>

        <h2 class="text-headline-md text-fg">Mis pedidos</h2>
        @if (pedidos() === null) {
          <ui-skeleton class="h-40 w-full" />
        } @else if (!pedidos()!.length) {
          <ui-empty-state icon="shopping_bag" title="Aún no tienes pedidos" text="Los pedidos que hagas con tu sesión iniciada aparecen aquí con su estado de pago y envío.">
            <a uiButton routerLink="/personaliza"><ui-icon name="shield" [size]="18" />Crea tu escudo</a>
            <a uiButton variant="outline" routerLink="/tienda">Ver la tienda</a>
          </ui-empty-state>
        } @else {
          <ul class="flex flex-col gap-space-sm">
            @for (p of pedidos(); track p.codigo) {
              @let e = estados[p.estado];
              <li>
                <a
                  [routerLink]="['/pedido', p.codigo]"
                  class="flex flex-col gap-space-sm rounded-lg border border-line bg-surface p-space-md shadow-elev-1 transition-colors hover:border-brand sm:flex-row sm:items-center"
                >
                  <span class="min-w-0 flex-1">
                    <span class="flex flex-wrap items-center gap-space-sm">
                      <span class="tnum text-title-md text-fg">{{ p.codigo }}</span>
                      <ui-status-pill [tone]="e.tone" boxed>{{ e.label }}</ui-status-pill>
                    </span>
                    <span class="mt-1 block truncate text-body-sm text-fg-muted">
                      {{ p.creadoEn | date: 'd MMM y' }} · {{ resumen(p) }}
                    </span>
                    @if (p.guia) {
                      <span class="mt-1 block text-body-sm text-fg">Guía <span class="tnum font-semibold">{{ p.guia }}</span>{{ p.transportadora ? ' · ' + p.transportadora : '' }}</span>
                    }
                  </span>
                  <span class="flex items-center justify-between gap-space-md sm:justify-end">
                    <span class="tnum text-title-lg font-bold text-fg">{{ p.total | cop }}</span>
                    <span class="inline-flex items-center gap-1 text-label-md text-brand-text">Ver seguimiento<ui-icon name="arrow_forward" [size]="18" /></span>
                  </span>
                </a>
              </li>
            }
          </ul>
        }
        @if (cargaError()) {
          <p role="alert" class="text-body-sm text-danger">{{ cargaError() }}</p>
        }
      }
    </div>
  `,
})
export class Cuenta {
  /** ?volver=/checkout: después de ingresar regresa ahí (solo rutas internas). */
  readonly volver = input<string>();
  protected readonly vaAPagar = computed(() => (this.volver() ?? '').startsWith('/checkout'));
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);
  private readonly tienda = inject(TiendaService);

  protected readonly estados = ESTADOS;
  protected readonly modo = signal('ingresar');
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly pedidos = signal<Seguimiento[] | null>(null);
  protected readonly cargaError = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    codigo: [''],
    nombre: [''],
    correo: ['', [Validators.required, Validators.email]],
    telefono: [''],
    contrasena: ['', Validators.required],
    aceptaDatos: [false],
  });

  constructor() {
    effect(() => {
      if (!this.auth.activa()) return;
      this.pedidos.set(null);
      this.tienda.misPedidos().subscribe({
        next: (l) => this.pedidos.set(l),
        error: (e) => {
          this.pedidos.set([]);
          this.cargaError.set(mensajeError(e));
        },
      });
    });
  }

  protected resumen(p: Seguimiento): string {
    const n = p.items.reduce((t, i) => t + i.cantidad, 0);
    return `${n} artículo${n === 1 ? '' : 's'}` + (p.ciudad ? ` · ${p.ciudad}` : '');
  }

  protected readonly solicitado = signal(false);
  protected readonly permiso = signal('');

  protected cambiarModo(modo: string): void {
    if (this.enviando()) return;
    this.modo.set(modo);
    this.solicitado.set(false);
    this.permiso.set('');
    this.form.controls.codigo.reset();
    this.form.controls.contrasena.reset();
    this.form.controls.aceptaDatos.reset();
    this.error.set('');
  }

  protected enviar(): void {
    if (this.enviando()) return;
    const v = this.form.getRawValue();
    const crear = this.modo() === 'crear';
    if (crear && !this.permiso()) {
      if (this.form.controls.correo.invalid || !v.aceptaDatos) {
        this.error.set('Completa un correo válido y la autorización de datos.');
        return;
      }
      this.error.set('');
      this.enviando.set(true);
      if (!this.solicitado()) {
        this.auth.solicitarAlta(v.correo.trim()).subscribe({
          next: (r) => {
            this.solicitado.set(true);
            if (r.estado === 'directo') this.permiso.set('directo');
          },
          error: () => {
            this.error.set('No se pudo solicitar el código. Intenta más tarde.');
            this.enviando.set(false);
          },
          complete: () => this.enviando.set(false),
        });
      } else {
        this.auth.verificarAlta(v.correo.trim(), v.codigo.trim()).subscribe({
          next: (r) => {
            this.enviando.set(false);
            this.form.controls.codigo.reset();
            if (r.permiso) this.permiso.set(r.permiso);
            else {
              this.cambiarModo('ingresar');
              this.error.set('Este correo ya tiene cuenta. Ingresa con tu contraseña.');
            }
          },
          error: () => {
            this.error.set('Código inválido o vencido. Revisa el correo o solicita otro.');
            this.enviando.set(false);
          },
        });
      }
      return;
    }
    if (this.form.invalid || (crear && (!v.nombre.trim() || v.contrasena.length < 10))) {
      this.error.set(crear ? 'Completa nombre, un correo válido y una contraseña de al menos 10 caracteres.' : 'Escribe tu correo y contraseña.');
      return;
    }
    this.error.set('');
    this.enviando.set(true);
    const req = crear
      ? this.auth.registrar(this.permiso(), v.nombre.trim(), v.correo.trim(), v.contrasena, v.telefono.trim())
      : this.auth.login(v.correo.trim(), v.contrasena);
    req.subscribe({
      next: () => {
        this.form.controls.contrasena.reset();
        this.permiso.set('');
        this.solicitado.set(false);
        const v = this.volver();
        if (v && v.startsWith('/') && !v.startsWith('//')) this.router.navigateByUrl(v);
      },
      error: (e) => {
        this.error.set(e?.status === 401 ? 'Correo o contraseña incorrectos.' : crear && e?.status === 400 ? 'Revisa los datos o solicita otro código.' : mensajeError(e));
        this.enviando.set(false);
      },
      complete: () => this.enviando.set(false),
    });
  }
}
