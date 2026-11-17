import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ECOSISTEMA } from '../../core/brand/brands';
import { CrmService, RegistroOut } from '../../core/services/crm.service';
import { ACTIVOS, cld } from '../personaliza/configurador.data';
import { SioDepthPhoto, UiButton, UiCard, UiCtaBand, UiFeatureCard, UiField, UiIcon, UiInput, UiSectionHeader } from '../../shared/ui';

/** Formulario corto que crea un lead en el CRM vía POST /api/leads (el backend agrega la apiKey). */
@Component({
  selector: 'app-lead-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, UiButton, UiField, UiIcon, UiInput],
  template: `
    @if (enviado()) {
      <p role="status" class="flex items-center gap-space-sm rounded-md bg-success/10 p-space-md text-body-md text-fg">
        <ui-icon name="check_circle" class="text-success" />{{ gracias() }}
      </p>
    } @else {
      <form [formGroup]="form" (ngSubmit)="enviar()" class="flex flex-col gap-space-md" novalidate>
        <div class="grid gap-space-md sm:grid-cols-2">
          <ui-field [for]="id('n')" label="Nombre" required>
            <input uiInput [id]="id('n')" formControlName="contacto" autocomplete="name" />
          </ui-field>
          <ui-field [for]="id('e')" label="Correo" required>
            <input uiInput [id]="id('e')" type="email" formControlName="email" autocomplete="email" />
          </ui-field>
          <ui-field [for]="id('t')" label="Celular">
            <input uiInput [id]="id('t')" type="tel" formControlName="telefono" autocomplete="tel" />
          </ui-field>
          <ui-field [for]="id('c')" label="Empresa (opcional)">
            <input uiInput [id]="id('c')" formControlName="empresa" autocomplete="organization" />
          </ui-field>
        </div>
        @if (conMensaje()) {
          <ui-field [for]="id('m')" label="¿En qué te ayudamos?">
            <textarea uiInput multiline [id]="id('m')" formControlName="solicitud"></textarea>
          </ui-field>
        }
        <label class="flex items-start gap-space-sm text-body-sm text-fg-muted">
          <input type="checkbox" formControlName="acepta" class="mt-0.5 size-5 shrink-0" />
          <span>Autorizo el tratamiento de mis datos según la <a href="/legal/privacidad" class="underline">política de privacidad</a>.</span>
        </label>
        @if (error()) {
          <p role="alert" class="text-body-sm text-danger">{{ error() }}</p>
        }
        <button uiButton type="submit" [disabled]="enviando()"><ui-icon name="send" [size]="18" />{{ enviando() ? 'Enviando…' : boton() }}</button>
      </form>
    }
  `,
})
export class LeadForm {
  readonly origen = input.required<string>();
  readonly boton = input('Enviar');
  readonly gracias = input('¡Gracias! Te contactamos muy pronto.');
  readonly conMensaje = input(true);
  /** Texto con el que arranca la solicitud (p. ej. el kit del configurador). */
  readonly solicitudInicial = input('');
  private readonly crm = inject(CrmService);
  protected readonly enviando = signal(false);
  protected readonly enviado = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    contacto: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    telefono: [''],
    empresa: [''],
    solicitud: [''],
    acepta: [false, Validators.requiredTrue],
  });

  ngOnInit(): void {
    if (this.solicitudInicial()) this.form.controls.solicitud.setValue(this.solicitudInicial());
  }

  protected id(s: string): string {
    return `${this.origen()}-${s}`;
  }

  protected enviar(): void {
    if (this.form.invalid) {
      this.error.set('Completa nombre, un correo válido y la autorización de datos.');
      return;
    }
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set('');
    this.crm
      .createLead({ empresa: v.empresa.trim(), contacto: v.contacto, email: v.email, telefono: v.telefono, solicitud: v.solicitud, origenLead: this.origen() })
      .subscribe({
        next: (r) => (r.success ? this.enviado.set(true) : this.error.set(r.error ?? 'No se pudo enviar.')),
        error: () => this.error.set('No se pudo enviar. Escríbenos a soporte@startiot.co.'),
        complete: () => this.enviando.set(false),
      });
  }
}

/**
 * Registro para AgentWallet (te damos el código de descuento de Start IoT) y DriveFlow (lista de espera).
 * POST /api/registros: uno por correo y línea; el backend lo envía al CRM como registro de esa línea, no como proyecto.
 */
@Component({
  selector: 'app-registro-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, UiButton, UiField, UiIcon, UiInput],
  template: `
    @if (resultado(); as r) {
      @if (r.codigoReferido) {
        <div role="status" class="flex flex-col gap-space-md">
          <p class="flex items-center gap-space-sm text-title-md text-fg"><ui-icon name="check_circle" filled class="text-success" />{{ r.nuevo ? '¡Listo! Este es tu código de descuento' : 'Ya estabas registrado. Tu código es' }}</p>
          <div class="flex items-center justify-between gap-space-sm rounded-md border-2 border-dashed border-brand bg-brand-soft p-space-md">
            <span class="tnum text-headline-md font-bold tracking-wider text-brand-text">{{ r.codigoReferido }}</span>
            <button uiButton variant="outline" size="sm" type="button" (click)="copiar(r.codigoReferido)">
              <ui-icon [name]="copiado() ? 'check' : 'content_copy'" [size]="18" />{{ copiado() ? 'Copiado' : 'Copiar' }}
            </button>
          </div>
          <p class="text-body-sm text-fg-muted">Escríbelo en «Código de referido» al crear tu plan en AgentWallet.</p>
          <a uiButton size="lg" [href]="r.url" target="_blank" rel="noopener"><ui-icon name="open_in_new" [size]="18" />Ir a AgentWallet</a>
        </div>
      } @else {
        <p role="status" class="flex items-center gap-space-sm rounded-md bg-success/10 p-space-md text-body-md text-fg">
          <ui-icon name="check_circle" class="text-success" />{{ r.nuevo ? gracias() : 'Ya estabas en la lista. Te escribimos cuando abra la beta.' }}
        </p>
      }
    } @else {
      <form [formGroup]="form" (ngSubmit)="enviar()" class="flex flex-col gap-space-md" novalidate>
        <div class="grid gap-space-md sm:grid-cols-2">
          <ui-field [for]="linea() + '-n'" label="Nombre" required>
            <input uiInput [id]="linea() + '-n'" formControlName="nombre" autocomplete="name" />
          </ui-field>
          <ui-field [for]="linea() + '-e'" label="Correo" required>
            <input uiInput [id]="linea() + '-e'" type="email" formControlName="email" autocomplete="email" />
          </ui-field>
        </div>
        <ui-field [for]="linea() + '-t'" label="Celular">
          <input uiInput [id]="linea() + '-t'" type="tel" formControlName="telefono" autocomplete="tel" />
        </ui-field>
        <label class="flex items-start gap-space-sm text-body-sm text-fg-muted">
          <input type="checkbox" formControlName="aceptaDatos" class="mt-0.5 size-5 shrink-0" />
          <span>Autorizo el tratamiento de mis datos según la <a href="/legal/privacidad" class="underline">política de privacidad</a>.</span>
        </label>
        @if (error()) {
          <p role="alert" class="text-body-sm text-danger">{{ error() }}</p>
        }
        <button uiButton size="lg" type="submit" [disabled]="enviando()"><ui-icon [name]="icono()" [size]="18" />{{ enviando() ? 'Enviando…' : boton() }}</button>
      </form>
    }
  `,
})
export class RegistroForm {
  readonly linea = input.required<'agentwallet' | 'driveflow'>();
  readonly boton = input('Registrarme');
  readonly icono = input('how_to_reg');
  readonly gracias = input('¡Listo! Te escribimos muy pronto.');
  private readonly crm = inject(CrmService);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly copiado = signal(false);
  protected readonly resultado = signal<RegistroOut | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    telefono: [''],
    aceptaDatos: [false, Validators.requiredTrue],
  });

  protected enviar(): void {
    if (this.form.invalid) {
      this.error.set('Completa nombre, un correo válido y la autorización de datos.');
      return;
    }
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set('');
    this.crm.registrar({ linea: this.linea(), nombre: v.nombre.trim(), email: v.email.trim(), telefono: v.telefono.trim(), aceptaDatos: true }).subscribe({
      next: (r) => this.resultado.set(r),
      error: () => {
        this.error.set('No se pudo registrar. Intenta de nuevo o escríbenos a soporte@startiot.co.');
        this.enviando.set(false);
      },
      complete: () => this.enviando.set(false),
    });
  }

  protected copiar(codigo: string): void {
    navigator.clipboard?.writeText(codigo).then(() => {
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    });
  }
}

@Component({
  selector: 'app-soluciones',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiFeatureCard, UiSectionHeader],
  template: `
    <div class="page-container flex flex-col gap-space-xl py-space-xl lg:py-space-2xl">
      <ui-section-header [level]="1" eyebrow="Ecosistema" title="Una sola casa, cinco soluciones" subtitle="Hardware, automatización, finanzas y movilidad conectados entre sí." />
      <ul class="grid gap-space-md md:grid-cols-2 lg:grid-cols-3">
        @for (e of ecosistema; track e.id) {
          <li><ui-feature-card [icon]="iconos[e.id]" [title]="e.label" [text]="e.descripcion" [link]="e.link" linkLabel="Conocer" /></li>
        }
      </ul>
    </div>
  `,
})
export class Soluciones {
  protected readonly ecosistema = ECOSISTEMA;
  protected readonly iconos: Record<string, string> = {
    startiot: 'hub', tienda: 'storefront', 'start-ai': 'smart_toy', agentwallet: 'account_balance_wallet', driveflow: 'route',
  };
}

/** /soluciones/agentwallet — "Maximiza". AgentWallet tiene su propia landing: aquí registramos al visitante y le damos el código de referido. */
@Component({
  selector: 'app-agentwallet',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RegistroForm, UiButton, UiCard, UiFeatureCard, UiIcon, UiSectionHeader],
  template: `
    <section class="border-b border-line bg-surface">
      <div class="page-container grid items-center gap-space-xl py-space-2xl lg:grid-cols-2 lg:py-24">
        <div class="flex flex-col gap-space-lg">
          <h1 class="text-headline-xl-mobile text-fg sm:text-display">Maximiza.</h1>
          <p class="max-w-xl text-body-lg text-fg-muted">El sistema de control financiero que te ayuda a hacer crecer tu patrimonio.</p>
          <div class="flex flex-wrap gap-space-sm">
            <a uiButton size="lg" href="#descuento"><ui-icon name="redeem" />Obtén tu descuento</a>
            <a uiButton size="lg" variant="outline" href="#como-funciona">Cómo funciona</a>
          </div>
        </div>
        <!-- Patrimonio que crece en capas -->
        <div class="relative flex h-72 items-end justify-center gap-space-sm rounded-lg border border-line bg-surface-2 p-space-lg" aria-hidden="true">
          @for (b of barras; track $index) {
            <div class="aw-capa flex w-full max-w-14 flex-col-reverse overflow-hidden rounded-t-md" [style.height.%]="b" [style.animation-delay.ms]="$index * 120">
              <span class="h-1/2 bg-action"></span><span class="h-1/3 bg-brand-soft"></span><span class="flex-1 bg-surface"></span>
            </div>
          }
        </div>
      </div>
    </section>
    <section id="caracteristicas" class="page-container py-space-2xl">
      <ui-section-header eyebrow="Capacidades" title="Todo tu dinero, bajo control" />
      <ul class="mt-space-lg grid gap-space-md md:grid-cols-2 lg:grid-cols-3">
        @for (c of capacidades; track c.t) {
          <li><ui-feature-card [icon]="c.i" [title]="c.t" [text]="c.d" /></li>
        }
      </ul>
    </section>
    <section id="como-funciona" class="border-y border-line bg-surface-2">
      <div class="page-container py-space-2xl">
        <ui-section-header eyebrow="Cómo funciona" title="Tres pasos" />
        <ol class="mt-space-lg grid gap-space-md md:grid-cols-3">
          @for (p of pasos; track p; let i = $index) {
            <li class="flex flex-col gap-space-sm rounded-lg border border-line bg-surface p-space-lg">
              <span class="tnum grid size-10 place-items-center rounded-full bg-action text-title-md font-bold">{{ i + 1 }}</span>
              <p class="text-title-lg text-fg">{{ p }}</p>
            </li>
          }
        </ol>
      </div>
    </section>
    <section id="seguridad" class="page-container py-space-2xl">
      <ui-section-header title="Tus datos cifrados y bajo tu control" />
      <ul class="mt-space-lg grid gap-space-md md:grid-cols-3">
        <li><ui-feature-card icon="lock" title="Conexiones cifradas" text="Tu información viaja y se guarda cifrada." /></li>
        <li><ui-feature-card icon="verified_user" title="Acceso con verificación" text="Solo tú entras a tu cuenta." /></li>
        <li><ui-feature-card icon="block" title="No vendemos tus datos" text="Tu información no se comparte con terceros." /></li>
      </ul>
    </section>
    <section id="descuento" class="page-container pb-space-2xl">
      <span id="planes"></span>
      <ui-card padding="lg" class="mx-auto grid max-w-4xl gap-space-lg overflow-hidden md:grid-cols-2 md:items-center">
        <div class="flex flex-col gap-space-sm">
          <span class="grid size-12 place-items-center rounded-lg bg-action"><ui-icon name="redeem" [size]="26" /></span>
          <h2 class="text-headline-md text-fg">Tu código de descuento</h2>
          <p class="text-body-md text-fg-muted">Por venir de Start IoT. Regístrate, copia el código y úsalo al crear tu plan en AgentWallet.</p>
        </div>
        <app-registro-form linea="agentwallet" boton="Quiero mi código" icono="redeem" />
      </ui-card>
    </section>
  `,
  styles: `
    .aw-capa { transform-origin: bottom; animation: crecer 1.2s cubic-bezier(.2,.8,.2,1) both; }
    @keyframes crecer { from { transform: scaleY(0.05); } to { transform: scaleY(1); } }
    @media (prefers-reduced-motion: reduce) { .aw-capa { animation: none; } }
  `,
})
export class AgentWallet {
  protected readonly barras = [28, 38, 46, 58, 70, 84, 100];
  protected readonly capacidades = [
    { i: 'account_balance', t: 'Cuentas en un lugar', d: 'Bancos, efectivo y tarjetas consolidados.' },
    { i: 'pie_chart', t: 'Presupuesto vivo', d: 'Sabes cuánto puedes gastar hoy sin afectar tus metas.' },
    { i: 'event_repeat', t: 'Obligaciones al día', d: 'Recordatorios de pagos, deudas y suscripciones.' },
    { i: 'trending_up', t: 'Patrimonio que crece', d: 'Metas de ahorro e inversión con seguimiento.' },
    { i: 'smart_toy', t: 'Asistente con IA', d: 'Pregunta en lenguaje natural y recibe recomendaciones.' },
    { i: 'store', t: 'Personal y negocio', d: 'Separa tus finanzas personales de las de tu empresa.' },
  ];
  protected readonly pasos = ['Conecta tus cuentas y gastos', 'Define tus metas', 'Sigue el plan y mira crecer tu patrimonio'];
}

/** /soluciones/driveflow — en desarrollo: landing + lista de espera (POST /api/registros → CRM). Marca siempre oscura. */
@Component({
  selector: 'app-driveflow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RegistroForm, SioDepthPhoto, UiButton, UiCard, UiFeatureCard, UiIcon, UiSectionHeader],
  template: `
    <section class="border-b border-line bg-surface">
      <div class="page-container grid items-center gap-space-xl py-space-2xl lg:grid-cols-2 lg:py-24">
        <div class="flex flex-col gap-space-lg">
          <h1 class="text-headline-xl-mobile font-light text-fg sm:text-display">Tu moto, conectada.</h1>
          <p class="max-w-xl text-body-lg text-fg-muted">Telemetría, rutas y seguridad para conductores y flotas de motos, con un dispositivo que se instala en minutos.</p>
          <div class="flex flex-wrap items-center gap-space-sm">
            <a uiButton size="lg" href="#waitlist"><ui-icon name="how_to_reg" />Únete a la lista de espera</a>
            <span class="text-body-sm text-fg-muted">En desarrollo · beta privada</span>
          </div>
        </div>
        <!-- Placa clara a propósito: la foto tiene fondo blanco; marco y sombra para que no parezca pegada -->
        <div class="placa-clara relative aspect-[700/292] overflow-hidden rounded-xl bg-white shadow-elev-3 ring-1 ring-line">
          <sio-depth-photo class="size-full" [src]="moto" alt="Moto con el dispositivo DriveFlow instalado" priority />
          <span class="df-led absolute top-[21%] left-[22.6%] size-3 rounded-full bg-highlight" aria-hidden="true"></span>
        </div>
      </div>
    </section>
    <section id="experiencia" class="page-container py-space-2xl">
      <ui-section-header eyebrow="Experiencia móvil" title="Todo desde el celular" />
      <ul class="mt-space-lg grid gap-space-md md:grid-cols-3">
        <li><ui-feature-card icon="route" title="Rutas y viajes" text="Cada recorrido con distancia, tiempo y consumo." /></li>
        <li><ui-feature-card icon="lock" title="Antirrobo" text="Alertas de movimiento y apagado remoto." /></li>
        <li><ui-feature-card icon="build" title="Mantenimiento" text="Te avisa del cambio de aceite y la cadena." /></li>
      </ul>
    </section>
    <section id="empresas" class="border-y border-line bg-surface-2">
      <div class="page-container py-space-2xl">
        <ui-section-header title="Flotas de domicilios y mensajería" subtitle="Para empresas con motos en la calle todo el día." />
        <ul class="mt-space-lg grid gap-space-md md:grid-cols-3">
          <li><ui-feature-card icon="dashboard" title="Panel de flota" text="Todas tus motos en un mapa, en tiempo real." /></li>
          <li><ui-feature-card icon="speed" title="Puntuación de conducción" text="Frenadas, aceleraciones y excesos por conductor." /></li>
          <li><ui-feature-card icon="summarize" title="Reportes de operación" text="Kilómetros, tiempos y entregas por día." /></li>
        </ul>
      </div>
    </section>
    <section id="tecnologia" class="page-container py-space-2xl">
      <ui-section-header eyebrow="Tecnología" title="Firmware propio, nube propia" subtitle="Dispositivo con RTOS, conectividad 4G y servicios en la nube del ecosistema Start IoT." />
    </section>
    <section id="waitlist" class="page-container pb-space-2xl">
      <ui-card padding="lg" class="mx-auto max-w-2xl">
        <h2 class="text-headline-md text-fg">Únete a la lista de espera</h2>
        <p class="mt-space-xs mb-space-md text-body-md text-fg-muted">Los primeros 200 reciben el dispositivo con precio de lanzamiento.</p>
        <app-registro-form linea="driveflow" boton="Quiero estar en la beta" gracias="¡Listo! Estás en la lista. Te escribimos cuando abra la beta." />
      </ui-card>
    </section>
  `,
  styles: `
    .df-led { box-shadow: 0 0 12px 4px var(--color-highlight); animation: led 1.6s ease-in-out infinite; }
    @keyframes led { 50% { opacity: .35; } }
    @media (prefers-reduced-motion: reduce) { .df-led { animation: none; } }
  `,
})
export class DriveFlow {
  protected readonly moto = cld(ACTIVOS.find((a) => a.id === 'moto')!.imagen!, 1400);
}

@Component({
  selector: 'app-nosotros',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiButton, UiCtaBand, UiFeatureCard, UiSectionHeader],
  template: `
    <div class="page-container flex flex-col gap-space-xl py-space-xl lg:py-space-2xl">
      <ui-section-header [level]="1" eyebrow="Nosotros" title="Somos la revolución del IoT en Colombia"
        subtitle="Start IoT conecta personas, vehículos y negocios con hardware homologado, software propio e inteligencia artificial." />
      <ul class="grid gap-space-md md:grid-cols-3">
        <li><ui-feature-card icon="verified" title="Hardware probado" text="Cada equipo se prueba en redes colombianas antes de venderse." /></li>
        <li><ui-feature-card icon="engineering" title="Instalación profesional" text="Red de instaladores certificados en las principales ciudades." /></li>
        <li><ui-feature-card icon="hub" title="Un ecosistema" text="Rastreo, automatización, finanzas y movilidad hablan entre sí." /></li>
      </ul>
      <ui-cta-band eyebrow="Inversionistas y aliados" eyebrowIcon="handshake" title="Construyamos juntos" text="Si quieres invertir, distribuir o instalar con nosotros, hablemos.">
        <a actions uiButton routerLink="/contacto">Contactar</a>
      </ui-cta-band>
    </div>
  `,
})
export class Nosotros {}

@Component({
  selector: 'app-contacto',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LeadForm, UiCard, UiIcon, UiSectionHeader],
  template: `
    <div class="page-container grid items-start gap-space-xl py-space-xl lg:grid-cols-12 lg:py-space-2xl">
      <div class="flex flex-col gap-space-md lg:col-span-5">
        <ui-section-header [level]="1" eyebrow="Contacto" title="Hablemos" subtitle="Cotizaciones, soporte, garantías o alianzas. Respondemos en horario hábil." />
        <p class="flex items-center gap-space-sm text-body-md text-fg"><ui-icon name="mail" class="text-highlight" />soporte&#64;startiot.co</p>
        <p class="flex items-center gap-space-sm text-body-md text-fg"><ui-icon name="schedule" class="text-highlight" />Lunes a viernes, 8:00 a 18:00</p>
      </div>
      <ui-card padding="lg" class="lg:col-span-7">
        <app-lead-form origen="portal_contacto" />
      </ui-card>
    </div>
  `,
})
export class Contacto {}
