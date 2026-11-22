import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ECOSISTEMA } from '../../core/brand/brands';
import { CrmService, RegistroOut } from '../../core/services/crm.service';
import { ESCRITORIO, momento, porPalabras } from '../../core/motion/gsap';
import { ISOTIPO, LOGO, LOGO_ALTO, LOGO_ANCHO } from './marcaEdifica';
import { cld } from '../personaliza/configurador.data';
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
          <p class="text-body-sm text-fg-muted">Escríbelo en «Código de referido» al crear tu plan en Edifica.</p>
          <a uiButton size="lg" [href]="r.url" target="_blank" rel="noopener"><ui-icon name="open_in_new" [size]="18" />Ir a Edifica</a>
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

/**
 * /soluciones/edifica — Edifica (antes AgentWallet), docs/IDENTIDAD_LINEAS.md: azul hielo, azul petróleo,
 * azul marino y la flecha amarilla, Roboto, voz cálida y honesta. Proyecto aparte: el portal la presenta,
 * registra al visitante (código de referido de Start IoT) y lo envía a su landing.
 * Momento propio, el mismo de su landing: las cuentas llegan regadas y se ordenan al bajar.
 */
const FACTURAS = [
  { nombre: 'Arriendo', dia: '1 de nov.', monto: '$1.200.000', caos: 'translate(-118%, -40%) rotate(-12deg)' },
  { nombre: 'Tarjeta de crédito', dia: '5 de nov.', monto: '$420.000', caos: 'translate(-8%, -150%) rotate(9deg)' },
  { nombre: 'Luz', dia: '8 de nov.', monto: '$148.300', caos: 'translate(-96%, 160%) rotate(7deg)' },
  { nombre: 'Internet', dia: '12 de nov.', monto: '$89.900', caos: 'translate(30%, 40%) rotate(-8deg)' },
  { nombre: 'Celular', dia: '15 de nov.', monto: '$55.000', caos: 'translate(-60%, 330%) rotate(-16deg)' },
  { nombre: 'Agua', dia: '20 de nov.', monto: '$62.700', caos: 'translate(24%, 290%) rotate(13deg)' },
];

@Component({
  selector: 'app-edifica',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RegistroForm, UiButton, UiIcon],
  template: `
    <section class="escenario relative overflow-hidden bg-surface">
      <div class="page-container grid min-h-[86svh] items-center gap-space-xl py-space-2xl lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <svg [attr.viewBox]="'0 0 ' + logoAncho + ' ' + logoAlto" class="h-9 w-auto" role="img" aria-label="Edifica">
            <path [attr.d]="logo.turquesa" class="logo-turquesa" />
            <path [attr.d]="logo.pata" class="logo-marino" />
            <path [attr.d]="logo.flecha" class="logo-flecha" />
            <path [attr.d]="logo.letras" class="logo-marino" fill-rule="evenodd" />
          </svg>
          <div class="mt-space-xl grid [grid-template-areas:'titular']">
            <div class="titular-dolor [grid-area:titular]">
              <h1 class="max-w-[13ch] text-[2.75rem] leading-[1.02] font-bold tracking-tight text-balance text-fg md:text-[4.25rem]">
                Facturas regadas. Plata que no alcanza.
              </h1>
              <p class="mt-space-md max-w-[46ch] text-body-lg text-fg-muted">
                Llegar a fin de mes cruzando los dedos agota. Casi nunca es por ganar poco: es por no saber a dónde se va tu dinero.
              </p>
            </div>
            <div class="titular-orden opacity-0 [grid-area:titular]" aria-hidden="true">
              <p class="max-w-[14ch] text-[2.75rem] leading-[1.02] font-bold tracking-tight text-balance text-fg md:text-[4.25rem]">Cada cuenta en su fecha.</p>
              <p class="mt-space-md max-w-[46ch] text-body-lg text-fg-muted">
                Edifica ordena tus fechas, te avisa a tiempo y te muestra en qué etapa de salud financiera estás.
              </p>
            </div>
          </div>
          <div class="mt-space-xl flex flex-wrap items-center gap-space-sm">
            <a uiButton size="lg" href="#descuento"><ui-icon name="redeem" />Obtén tu código de descuento</a>
            <a uiButton size="lg" variant="outline" [href]="landing" target="_blank" rel="noopener">Conoce Edifica<ui-icon name="open_in_new" [size]="18" /></a>
          </div>
          <p class="mt-space-sm text-body-sm text-fg-muted">Gratis · Android y iPhone</p>
        </div>

        <div class="telefono relative mx-auto w-full max-w-[330px] p-[26px]">
          <div class="marco absolute inset-0 rounded-[2.25rem] border-[10px] border-[var(--edifica-marino)] bg-[var(--sys-bg-canvas)] shadow-elev-3" aria-hidden="true"></div>
          <div class="relative mb-space-sm flex items-baseline justify-between px-1">
            <p class="font-bold text-fg">Tus vencimientos</p>
            <p class="text-body-sm text-fg-muted">Noviembre</p>
          </div>
          <ul class="relative flex flex-col gap-2">
            @for (f of facturas; track f.nombre) {
              <li class="factura relative z-10" [style.--caos]="f.caos">
                <div class="flex items-center justify-between gap-space-sm rounded-[8px] bg-surface px-space-sm py-2.5 shadow-elev-2">
                  <span class="min-w-0">
                    <span class="block truncate text-label-md font-semibold text-fg">{{ f.nombre }}</span>
                    <span class="block text-body-sm text-fg-muted">Vence el {{ f.dia }}</span>
                  </span>
                  <span class="tnum text-label-md font-semibold text-fg">{{ f.monto }}</span>
                </div>
              </li>
            }
          </ul>
        </div>
      </div>
    </section>

    <section class="border-y border-line bg-[var(--sys-bg-canvas)]">
      <div class="page-container grid gap-space-lg py-space-2xl md:grid-cols-2 md:items-center">
        <div>
          <h2 class="max-w-[16ch] text-headline-lg font-bold tracking-tight text-fg">No estás solo. Pregúntale a Max.</h2>
          <p class="mt-space-sm max-w-[46ch] text-body-lg text-fg-muted">
            Max es tu asistente con IA. Antes de una compra grande, pregúntale: ya conoce tus números y te responde claro, con tus datos y sin rodeos.
          </p>
        </div>
        <ol class="flex flex-col gap-space-sm">
          @for (p of ['Tú registras', 'Max analiza', 'Tú decides']; track p; let i = $index) {
            <li class="flex items-center gap-space-sm text-title-lg text-fg">
              <span class="piso grid size-10 place-items-center rounded-[8px] bg-action text-label-md font-bold">{{ i + 1 }}</span>{{ p }}
            </li>
          }
        </ol>
      </div>
    </section>

    <section id="descuento" class="page-container py-space-2xl">
      <span id="planes"></span>
      <div class="mx-auto grid max-w-4xl gap-space-lg rounded-[16px] border border-line bg-surface p-space-lg shadow-elev-2 md:grid-cols-2 md:items-center">
        <div class="flex flex-col gap-space-sm">
          <svg viewBox="0 0 100 100" class="size-12" aria-hidden="true">
            <path [attr.d]="isotipo.turquesa" class="logo-turquesa" />
            <path [attr.d]="isotipo.pata" class="logo-marino" />
            <path [attr.d]="isotipo.flecha" class="logo-flecha" />
          </svg>
          <h2 class="text-headline-md font-bold text-fg">Tu código de descuento</h2>
          <p class="text-body-md text-fg-muted">Por venir de Start IoT. Regístrate, copia el código y úsalo al crear tu plan en Edifica.</p>
        </div>
        <app-registro-form linea="agentwallet" boton="Quiero mi código" icono="redeem" />
      </div>
    </section>
  `,
  styles: `
    .logo-turquesa { fill: var(--edifica-turquesa); }
    .logo-marino { fill: var(--edifica-marino); }
    .logo-flecha { fill: var(--edifica-flecha); }
    .factura { transform: var(--caos); }
    @media (prefers-reduced-motion: reduce) { .factura { transform: none; } }
    @media (max-width: 1023px) { .factura { transform: none; } }
  `,
})
export class Edifica {
  protected readonly logo = LOGO;
  protected readonly isotipo = ISOTIPO;
  protected readonly logoAncho = LOGO_ANCHO;
  protected readonly logoAlto = LOGO_ALTO;
  protected readonly facturas = FACTURAS;
  protected readonly landing = 'https://agentwallet.co/?utm_source=startiot&utm_medium=portal&utm_campaign=referido';

  constructor() {
    // Momento de Edifica: el titular entra por palabras; al bajar, las cuentas regadas se ordenan,
    // el titular cambia del problema al orden y los pasos con Max suben como pisos.
    momento((h) => {
      const { gsap, raiz } = h;
      porPalabras(h, '.titular-dolor h1');
      gsap.from(raiz.querySelectorAll('.factura > div'), { y: -70, opacity: 0, rotation: (i: number) => (i % 2 ? 14 : -14), duration: 1, stagger: 0.07, delay: 0.35, ease: 'expo.out' });
      gsap.matchMedia().add(ESCRITORIO, () => {
        gsap
          .timeline({
            defaults: { ease: 'power2.inOut' },
            scrollTrigger: { trigger: raiz.querySelector('.escenario'), start: 'top top', end: '+=110%', pin: true, scrub: 0.6 },
          })
          .to(raiz.querySelectorAll('.factura'), { transform: 'translate(0%, 0%) rotate(0deg)', duration: 1, stagger: 0.05 }, 0)
          .to(raiz.querySelector('.titular-dolor'), { opacity: 0, y: -24, duration: 0.4 }, 0.35)
          .fromTo(raiz.querySelector('.titular-orden'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5 }, 0.6);
      });
      gsap.from(raiz.querySelectorAll('.piso'), {
        yPercent: 120,
        opacity: 0,
        duration: 0.7,
        stagger: 0.15,
        ease: 'back.out(1.7)',
        scrollTrigger: { trigger: raiz.querySelector('.piso'), start: 'top 85%', once: true },
      });
    });
  }
}

/** /soluciones/driveflow — en desarrollo: landing + lista de espera (POST /api/registros → CRM). Marca siempre oscura. */
@Component({
  selector: 'app-driveflow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RegistroForm, SioDepthPhoto, UiButton, UiCard, UiFeatureCard, UiIcon, UiSectionHeader],
  template: `
    <section class="relative overflow-hidden border-b border-line bg-surface">
      <!-- Momento de DriveFlow: la ruta se dibuja mientras bajas -->
      <svg class="ruta pointer-events-none absolute inset-0 size-full" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M -58 458 C 202 364, 374 499, 605 406 S 950 177, 1210 250 S 1411 156, 1498 114" />
      </svg>
      <div class="relative page-container grid items-center gap-space-xl py-space-2xl lg:grid-cols-2 lg:py-24">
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
    .ruta path { fill: none; stroke: var(--brand-highlight); stroke-width: 3; stroke-linecap: round; opacity: .55; }
    .df-led { box-shadow: 0 0 12px 4px var(--color-highlight); animation: led 1.6s ease-in-out infinite; }
    @keyframes led { 50% { opacity: .35; } }
    @media (prefers-reduced-motion: reduce) { .df-led { animation: none; } }
  `,
})
export class DriveFlow {
  constructor() {
    // Momento de DriveFlow: el titular entra por palabras y la ruta se traza; al bajar termina de recorrerse.
    momento((h) => {
      const { gsap, raiz } = h;
      porPalabras(h, 'h1', { stagger: 0.09 });
      const ruta = raiz.querySelector<SVGPathElement>('.ruta path');
      if (!ruta) return;
      const largo = ruta.getTotalLength();
      gsap.set(ruta, { strokeDasharray: largo, strokeDashoffset: largo });
      gsap.to(ruta, { strokeDashoffset: largo * 0.45, duration: 1.6, delay: 0.3, ease: 'power2.out' });
      // Parte de donde la dejó la entrada (45 %) y termina de recorrerse con el scroll.
      gsap.fromTo(ruta, { strokeDashoffset: largo * 0.45 }, {
        strokeDashoffset: 0,
        ease: 'none',
        immediateRender: false,
        scrollTrigger: { trigger: raiz.querySelector('section'), start: 'top top', end: 'bottom top', scrub: 0.5 },
      });
    });
  }

  // Foto propia de DriveFlow (la del configurador cambió a la de Start IoT).
  protected readonly moto = cld('https://res.cloudinary.com/dsr4y9xyl/image/upload/v1739264943/6_lsntlw.png', 1400);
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
