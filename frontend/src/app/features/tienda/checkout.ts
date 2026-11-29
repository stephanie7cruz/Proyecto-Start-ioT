import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnDestroy, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CheckoutProgress } from '../../core/layout/checkout-layout';
import { CartService } from '../../core/cart/cart.service';
import { AuthService } from '../../core/auth/auth';
import { TiendaService, mensajeError } from '../../core/services/tienda.service';
import { EMPRESA, whatsapp } from '../../core/brand/empresa';
import { CopPipe, UiButton, UiCard, UiEmptyState, UiField, UiIcon, UiInput } from '../../shared/ui';

export const DEPARTAMENTOS = [
  'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá', 'Caldas', 'Caquetá', 'Casanare',
  'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca', 'Guainía', 'Guaviare', 'Huila', 'La Guajira', 'Magdalena',
  'Meta', 'Nariño', 'Norte de Santander', 'Putumayo', 'Quindío', 'Risaralda', 'San Andrés y Providencia', 'Santander',
  'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada',
];

/** /checkout: identificación → entrega → pago en Wompi. El total lo calcula el backend. */
@Component({
  selector: 'app-checkout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, CopPipe, UiButton, UiCard, UiEmptyState, UiField, UiIcon, UiInput],
  template: `
    <div class="page-container py-space-xl lg:py-space-2xl">
      @if (!cart.list().length) {
        <ui-empty-state icon="shopping_bag" title="No hay productos para pagar" text="Agrega productos o crea tu escudo de seguridad.">
          <a uiButton routerLink="/tienda">Ir a la tienda</a>
        </ui-empty-state>
      } @else {
        <p class="mb-space-md flex flex-wrap items-center gap-space-sm rounded-lg border border-line bg-surface p-space-md text-body-md text-fg">
          <ui-icon name="verified_user" class="text-brand-text" />
          <span class="flex-1">Compras como <strong>{{ auth.correo() }}</strong>. Este pedido y su envío quedan en «Mi cuenta».</span>
        </p>
        <h1 class="sr-only">Pago seguro</h1>
        <form [formGroup]="form" (ngSubmit)="pagar()" class="grid items-start gap-space-lg lg:grid-cols-12" novalidate>
          <div class="flex min-w-0 flex-col gap-space-lg lg:col-span-7">
            <div formGroupName="cliente" role="group" aria-labelledby="g-datos" class="flex flex-col gap-space-md rounded-lg border border-line bg-surface p-space-lg">
              <h2 id="g-datos" class="text-headline-md text-fg">1. Tus datos</h2>
              <ui-field for="nombre" label="Nombre completo" required [error]="err('cliente.nombre')">
                <input uiInput id="nombre" formControlName="nombre" autocomplete="name" />
              </ui-field>
              <div class="grid gap-space-md sm:grid-cols-2">
                <ui-field for="email" label="Correo" required [error]="err('cliente.email')" hint="Aquí te llega la confirmación.">
                  <input uiInput id="email" type="email" formControlName="email" autocomplete="email" />
                </ui-field>
                <ui-field for="telefono" label="Celular" required [error]="err('cliente.telefono')">
                  <input uiInput id="telefono" type="tel" formControlName="telefono" autocomplete="tel" inputmode="tel" />
                </ui-field>
              </div>
              <ui-field for="documento" label="Cédula o NIT" hint="Para la factura electrónica.">
                <input uiInput id="documento" formControlName="documento" />
              </ui-field>
            </div>

            <div formGroupName="direccion" role="group" aria-labelledby="g-entrega" class="flex flex-col gap-space-md rounded-lg border border-line bg-surface p-space-lg">
              <h2 id="g-entrega" class="text-headline-md text-fg">2. Entrega</h2>
              <div class="grid gap-space-md sm:grid-cols-2">
                <ui-field for="departamento" label="Departamento" required [error]="err('direccion.departamento')">
                  <select uiInput id="departamento" formControlName="departamento" autocomplete="address-level1">
                    <option value="">Elige…</option>
                    @for (d of departamentos; track d) {
                      <option [value]="d">{{ d }}</option>
                    }
                  </select>
                </ui-field>
                <ui-field for="ciudad" label="Ciudad o municipio" required [error]="err('direccion.ciudad')">
                  <input uiInput id="ciudad" formControlName="ciudad" autocomplete="address-level2" />
                </ui-field>
              </div>
              <ui-field for="linea1" label="Dirección" required [error]="err('direccion.linea1')">
                <input uiInput id="linea1" formControlName="linea1" autocomplete="address-line1" placeholder="Cra 00 # 00-00" />
              </ui-field>
              <ui-field for="linea2" label="Apartamento, barrio, referencia">
                <input uiInput id="linea2" formControlName="linea2" autocomplete="address-line2" />
              </ui-field>
              <ui-field for="notas" label="Notas para la entrega">
                <textarea uiInput multiline id="notas" formControlName="notas"></textarea>
              </ui-field>
            </div>
          </div>

          <ui-card padding="md" class="flex flex-col gap-space-md lg:sticky lg:top-20 lg:col-span-5">
            <h2 class="text-headline-md text-fg">3. Resumen y pago</h2>
            <ul class="flex flex-col divide-y divide-line">
              @for (i of cart.list(); track i.slug) {
                <li class="flex justify-between gap-space-sm py-space-xs text-body-md">
                  <span class="text-fg">{{ i.cantidad }} × {{ i.nombre }}</span>
                  <span class="tnum shrink-0 text-fg-muted">{{ i.precio * i.cantidad | cop }}</span>
                </li>
              }
            </ul>
            <div class="flex items-baseline justify-between border-t border-line pt-space-sm">
              <span class="text-title-md text-fg">Total</span>
              <span class="tnum text-headline-lg text-fg">{{ cart.total() | cop }}</span>
            </div>
            <p class="text-body-sm text-fg-subtle">El valor final se confirma en el servidor. Envío incluido.</p>

            <label class="flex items-start gap-space-sm text-body-sm text-fg-muted">
              <input type="checkbox" formControlName="aceptaTerminos" aria-label="Acepto términos, devoluciones y tratamiento de datos" class="shrink-0 mt-0.5 size-5 accent-[var(--color-brand)]" />
              <span>Acepto los <a routerLink="/legal/terminos" target="_blank" class="text-brand-text underline">términos</a>, la
                <a routerLink="/legal/devoluciones" target="_blank" class="text-brand-text underline">política de devoluciones</a> y el
                <a routerLink="/legal/privacidad" target="_blank" class="text-brand-text underline">tratamiento de mis datos</a> (Ley 1581 de 2012).</span>
            </label>
            @if (err('aceptaTerminos')) {
              <p class="text-body-sm text-danger">Debes aceptar para continuar.</p>
            }
            @if (error()) {
              <p role="alert" class="rounded-md bg-danger/10 p-space-sm text-body-sm text-danger">{{ error() }}</p>
            }
            <button uiButton size="lg" block type="submit" [disabled]="enviando()">
              <ui-icon name="lock" />{{ enviando() ? 'Creando tu pedido…' : 'Pagar con Wompi' }}
            </button>
            <p class="text-center text-body-sm text-fg-subtle">Tarjeta, PSE, Nequi o Bancolombia. Serás redirigido a Wompi.</p>
            <a [href]="whatsapp('Hola, tengo una duda antes de pagar mi pedido en Start.')" target="_blank" rel="noopener" class="flex min-h-11 items-center justify-center gap-space-xs text-body-sm font-semibold text-fg underline underline-offset-4">
              <ui-icon name="chat" [size]="16" />¿Dudas antes de pagar? Escríbenos por WhatsApp
            </a>
            <p class="text-center text-body-sm text-fg-subtle">{{ empresa.razonSocial }} · NIT {{ empresa.nit }}</p>
          </ui-card>
        </form>
      }
    </div>
  `,
})
export class Checkout implements OnDestroy {
  protected readonly cart = inject(CartService);
  protected readonly progress = inject(CheckoutProgress);
  protected readonly auth = inject(AuthService);
  protected readonly empresa = EMPRESA;
  protected readonly whatsapp = whatsapp;
  private readonly tienda = inject(TiendaService);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly departamentos = DEPARTAMENTOS;
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  private readonly intento = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    cliente: inject(FormBuilder).nonNullable.group({
      nombre: ['', [Validators.required, Validators.maxLength(160)]],
      email: ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.required, Validators.pattern(/^[+0-9 ()-]{7,20}$/)]],
      documento: [''],
    }),
    direccion: inject(FormBuilder).nonNullable.group({
      departamento: ['', Validators.required],
      ciudad: ['', Validators.required],
      linea1: ['', Validators.required],
      linea2: [''],
      notas: [''],
    }),
    aceptaTerminos: [false, Validators.requiredTrue],
  });

  constructor() {
    // Datos de la sesión: el pedido queda a nombre de esta cuenta.
    this.form.controls.cliente.patchValue({ nombre: this.auth.nombre(), email: this.auth.correo(), telefono: this.auth.telefono() });
    // La dirección del último pedido: solo llena lo que está vacío.
    this.tienda.ultimaDireccion().pipe(takeUntilDestroyed()).subscribe((d) => {
      const dir = this.form.controls.direccion;
      for (const k of ['departamento', 'ciudad', 'linea1', 'linea2'] as const) {
        if (d[k] && !dir.controls[k].value) dir.controls[k].setValue(d[k]!);
      }
      if (d.documento && !this.form.controls.cliente.controls.documento.value) this.form.controls.cliente.controls.documento.setValue(d.documento);
    });
    // Bogotá D.C. es a la vez departamento y ciudad: no hacerla escribir dos veces.
    this.form.controls.direccion.controls.departamento.valueChanges.pipe(takeUntilDestroyed()).subscribe((d) => {
      const ciudad = this.form.controls.direccion.controls.ciudad;
      if (d === 'Bogotá D.C.' && !ciudad.value.trim()) ciudad.setValue('Bogotá');
    });
    // El paso sale de lo que está completo (antes se marcaban con check al hacer clic, aunque estuvieran vacíos).
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const f = this.form.controls;
      this.progress.paso.set(f.cliente.invalid ? 1 : f.direccion.invalid ? 2 : 3);
    });
  }

  protected err(ruta: string): string {
    const c = this.form.get(ruta);
    if (!c || c.valid || !(c.touched || this.intento())) return '';
    if (c.hasError('required') || c.hasError('requiredTrue')) return 'Campo obligatorio';
    if (c.hasError('email')) return 'Correo inválido';
    if (c.hasError('pattern')) return 'Formato inválido';
    return 'Revisa este campo';
  }

  protected pagar(): void {
    this.intento.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.error.set('Revisa los campos marcados.');
      return;
    }
    this.enviando.set(true);
    this.error.set('');
    const v = this.form.getRawValue();
    const origen = this.browser ? new URLSearchParams(sessionStorage.getItem('siot-utm') ?? '').toString() || undefined : undefined;
    this.tienda
      .crearPedido({
        cliente: v.cliente,
        direccion: v.direccion,
        items: this.cart.list().map((i) => ({ slug: i.slug, cantidad: i.cantidad, detalle: i.detalle?.slice(0, 300) })),
        aceptaTerminos: v.aceptaTerminos,
        origen,
      })
      .subscribe({
        next: (r) => {
          // El pedido ya existe: se vacía el carrito para no pedir dos veces. Si el pago falla, /pedido ofrece pagar de nuevo.
          this.cart.clear();
          if (r.checkoutUrl && this.browser) location.assign(r.checkoutUrl);
          else this.router.navigate(['/pedido', r.codigo]);
        },
        error: (e) => {
          this.enviando.set(false);
          this.error.set(mensajeError(e));
        },
      });
  }

  ngOnDestroy(): void {
    this.progress.paso.set(1);
  }
}
