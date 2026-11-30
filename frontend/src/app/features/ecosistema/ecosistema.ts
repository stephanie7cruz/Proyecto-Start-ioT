import { ChangeDetectionStrategy, Component, DestroyRef, PLATFORM_ID, inject, input, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CrmService, RegistroOut } from '../../core/services/crm.service';
import { ESCRITORIO, momento, porPalabras } from '../../core/motion/gsap';
import { ISOTIPO, LOGO, LOGO_ALTO, LOGO_ANCHO } from './marcaEdifica';
import { environment } from '../../../environments/environment';
import { EMPRESA, whatsapp } from '../../core/brand/empresa';
import { LogoMarca, MarcaLogo, UiButton, UiCard, UiCtaBand, UiFeatureCard, UiField, UiIcon, UiInput, UiSectionHeader } from '../../shared/ui';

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
        <label class="flex min-h-11 cursor-pointer items-center gap-space-sm py-space-xs text-body-sm text-fg-muted">
          <input type="checkbox" formControlName="acepta" class="size-6 shrink-0 cursor-pointer" aria-label="Autorizo el tratamiento de mis datos según la política de privacidad" />
          <span>Autorizo el tratamiento de mis datos según la <a href="/legal/privacidad" class="inline-flex min-h-11 items-center underline">política de privacidad</a>.</span>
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
        error: () => this.error.set(`No se pudo enviar. Escríbenos a ${EMPRESA.correo} o por WhatsApp al ${EMPRESA.telefono}.`),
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
        <label class="flex min-h-11 cursor-pointer items-center gap-space-sm py-space-xs text-body-sm text-fg-muted">
          <input type="checkbox" formControlName="aceptaDatos" class="size-6 shrink-0 cursor-pointer" aria-label="Autorizo el tratamiento de mis datos según la política de privacidad" />
          <span>Autorizo el tratamiento de mis datos según la <a href="/legal/privacidad" class="inline-flex min-h-11 items-center underline">política de privacidad</a>.</span>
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
        this.error.set(`No se pudo registrar. Intenta de nuevo o escríbenos a ${EMPRESA.correo}.`);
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
  imports: [RouterLink, LogoMarca, UiIcon],
  template: `
    <div class="page-container py-space-xl lg:py-space-2xl">
      <h1 class="max-w-[18ch] text-[clamp(2rem,4vw,3.25rem)] leading-[1.08] font-semibold tracking-[-0.025em] text-balance text-fg">4 soluciones. Un solo aliado.</h1>
      <p class="mt-space-sm max-w-[60ch] text-body-lg text-fg-muted">Protegemos lo tuyo, automatizamos tu negocio, ordenamos tus finanzas y conectamos tu moto. Un mismo equipo responde por todo.</p>
      <ul class="mt-space-xl grid gap-space-md md:grid-cols-2">
        @for (m of marcas; track m.logo) {
          <li>
            <a [routerLink]="m.link" [fragment]="m.fragmento" class="marca-sol">
              <sio-logo [marca]="m.logo" [claro]="false" [compacto]="true" class="h-9!" />
              <p class="mt-space-md text-title-lg font-semibold text-fg">{{ m.frase }}</p>
              <p class="mt-space-xs text-body-md text-fg-muted">{{ m.texto }}</p>
              <span class="mt-space-md inline-flex items-center gap-1 text-label-md font-semibold text-fg">{{ m.cta }}<ui-icon name="arrow_forward" [size]="18" /></span>
            </a>
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .marca-sol { display: flex; flex-direction: column; height: 100%; padding: 1.75rem; border-radius: 1rem; background: var(--color-surface); box-shadow: 0 0 0 1px var(--color-line); transition: box-shadow .2s, transform .2s; }
    .marca-sol:hover { transform: translateY(-2px); box-shadow: 0 0 0 1px var(--color-fg-muted), var(--x-sombra-2); }
  `,
})
export class Soluciones {
  protected readonly marcas: { logo: MarcaLogo; frase: string; texto: string; cta: string; link: string; fragmento?: string }[] = [
    { logo: 'startiot', frase: 'Ve, controla y protege lo tuyo desde el celular.', texto: 'Rastreo GPS, cámaras, cerraduras y alarmas para tu casa, tu negocio y tus vehículos. Ves en 3D dónde va cada equipo antes de comprar.', cta: 'Ir a la tienda', link: '/tienda' },
    { logo: 'startai', frase: 'Tu equipo no se contrató para pasar papeles.', texto: 'Automatizamos la gestión documental, las cotizaciones y la atención por WhatsApp con software e IA a la medida.', cta: 'Pide tu diagnóstico', link: '/servicios', fragmento: 'diagnostico' },
    { logo: 'edifica', frase: 'Que el fin de mes deje de darte miedo.', texto: 'La app que junta tus cuentas, arma tu presupuesto y te acerca a tus metas con una IA que te rinde cuentas.', cta: 'Conoce Edifica', link: '/soluciones/edifica' },
    { logo: 'driveflow', frase: 'Tu moto ubicada, al día y protegida.', texto: 'GPS, SOAT, tecnomecánica, mantenimiento y multas de tu moto en una sola app. Lista de espera abierta.', cta: 'Únete a la lista de espera', link: '/soluciones/driveflow' },
  ];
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

    <section class="page-container py-space-2xl">
      <div class="grid items-center gap-space-2xl lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <figure class="ed-captura mx-auto"><img src="/marcas/edifica/inicio.webp" alt="Edifica: tu patrimonio y tu balance en la pantalla de inicio" loading="lazy" /></figure>
        <div>
          <h2 class="max-w-[18ch] text-headline-lg font-bold tracking-tight text-fg">Así se ve tu mes cuando tienes un plan.</h2>
          <p class="mt-space-sm max-w-[50ch] text-body-lg text-fg-muted">Tu patrimonio, tus cuentas y lo que viene, en la primera pantalla. Sin hojas de cálculo y sin adivinar.</p>
          <ol class="mt-space-lg grid gap-space-sm sm:grid-cols-3">
            @for (r of relato; track r.foto) {
              <li class="ed-paso">
                <img [src]="r.foto" [alt]="r.alt" loading="lazy" />
                <p><strong>{{ r.etapa }}</strong>{{ r.frase }}</p>
              </li>
            }
          </ol>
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
    .ed-captura { width: min(78vw, 290px); aspect-ratio: 9 / 19.5; margin: 0; overflow: hidden; border-radius: 2.3rem; border: 8px solid var(--x-ed); box-shadow: var(--x-sombra-3); }
    .ed-captura img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
    .ed-paso { overflow: hidden; border-radius: .875rem; background: var(--x-ed); color: var(--x-tinta); }
    .ed-paso img { width: 100%; aspect-ratio: 4 / 3.6; object-fit: cover; }
    .ed-paso p { padding: .85rem 1rem 1rem; font-size: .9375rem; line-height: 1.4; }
    .ed-paso strong { display: block; color: var(--x-ed-sol); font-size: .8125rem; }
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
  protected readonly relato = [
    { foto: '/marcas/edifica/dolor-facturas.webp', alt: 'Hombre preocupado revisando facturas', etapa: 'Antes', frase: 'Las facturas llegan juntas y no sabes cuál pagar primero.' },
    { foto: '/marcas/edifica/consulta-asistente.webp', alt: 'Mujer sonriendo mientras consulta su celular', etapa: 'Con Edifica', frase: 'Preguntas «¿me alcanza?» y te responde con tus números.' },
    { foto: '/marcas/edifica/calma-celular.webp', alt: 'Mujer tranquila revisando su celular', etapa: 'Después', frase: 'Cierras el mes con ahorro y una meta más cerca.' },
  ];
  /** Landing de Edifica del mismo ambiente (environment.edificaUrl; en staging la de aw-landing-staging). */
  protected readonly landing = `${environment.edificaUrl}/?utm_source=startiot&utm_medium=portal&utm_campaign=referido`;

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

/** /soluciones/driveflow — en desarrollo: foto real, capturas reales de la app y lista de espera (POST /api/registros → CRM). */
@Component({
  selector: 'app-driveflow',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LogoMarca, RegistroForm, UiIcon],
  template: `
    <section class="df-hero relative isolate overflow-hidden">
      <img [src]="foto" alt="Motociclista con casco sobre su moto en la ciudad" class="df-foto" fetchpriority="high" />
      <div class="df-velo" aria-hidden="true"></div>
      <div class="page-container relative flex min-h-[78svh] flex-col justify-center py-space-2xl">
        <sio-logo marca="driveflow" class="h-12!" />
        <h1 class="df-titulo mt-space-lg">Tu moto ubicada, al día y protegida.</h1>
        <p class="mt-space-md max-w-[50ch] text-[1.125rem] leading-relaxed text-[var(--x-tinta-suave)]">
          Sabes dónde está tu moto, cuándo vence el SOAT y cuándo le toca mantenimiento, sin carpetas ni recordatorios sueltos. Todo en una app pensada para quien vive en dos ruedas.
        </p>
        <div class="mt-space-lg flex flex-wrap items-center gap-space-md">
          <a href="#lista" class="df-boton"><ui-icon name="how_to_reg" [size]="18" />Únete a la lista de espera</a>
          <span class="text-body-sm text-[var(--x-tinta-suave)]">En desarrollo. Te avisamos primero cuando abramos.</span>
        </div>
      </div>
    </section>

    <section class="df-app">
      <div class="page-container grid items-center gap-space-2xl py-space-2xl lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:py-28">
        <div>
          <h2 class="df-subtitulo">Lo que hoy tienes regado, en una sola pantalla.</h2>
          <ul class="mt-space-lg grid gap-space-md">
            @for (g of grupos; track g.t) {
              <li class="df-grupo">
                <ui-icon [name]="g.i" [size]="24" class="text-[var(--x-df-2)]" />
                <div>
                  <p class="font-semibold text-[var(--x-tinta)]">{{ g.t }}</p>
                  <p class="mt-1 text-[var(--x-tinta-suave)]">{{ g.d }}</p>
                </div>
              </li>
            }
          </ul>
        </div>
        <div class="df-telefonos relative mx-auto">
          @for (c of capturas; track c.src; let i = $index) {
            <figure class="df-telefono" [class.visible]="captura() === i"><img [src]="c.src" [alt]="c.alt" loading="lazy" /></figure>
          }
          <div class="df-puntos" role="tablist" aria-label="Pantallas de DriveFlow">
            @for (c of capturas; track c.src; let i = $index) {
              <button type="button" role="tab" [attr.aria-selected]="captura() === i" [attr.aria-label]="c.alt" [class.activo]="captura() === i" (click)="captura.set(i)"></button>
            }
          </div>
        </div>
      </div>
    </section>

    <section id="lista" class="df-app scroll-mt-14 pb-space-2xl">
      <div class="page-container">
        <div class="df-formulario mx-auto max-w-2xl">
          <h2 class="text-headline-md font-semibold text-[var(--x-tinta)]">Únete a la lista de espera</h2>
          <p class="mt-space-xs mb-space-md text-body-md text-[var(--x-tinta-suave)]">Déjanos tus datos y te escribimos apenas abramos, antes que a nadie.</p>
          <app-registro-form linea="driveflow" boton="Unirme a la lista de espera" gracias="¡Listo! Estás en la lista. Te escribimos apenas abramos." />
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; background: var(--x-df-fondo); color: var(--x-tinta); }
    .df-foto { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; }
    .df-velo { position: absolute; inset: 0; z-index: -1; background: var(--x-df-fondo); opacity: .72; }
    .df-titulo { max-width: 15ch; font-size: clamp(2.4rem, 5vw, 4.25rem); line-height: 1.04; font-weight: 600; letter-spacing: -0.025em; text-wrap: balance; }
    .df-subtitulo { max-width: 20ch; font-size: clamp(1.8rem, 3.4vw, 2.75rem); line-height: 1.1; font-weight: 600; letter-spacing: -0.02em; text-wrap: balance; }
    .df-boton { display: inline-flex; align-items: center; gap: .5rem; height: 3rem; padding: 0 1.25rem; border-radius: .625rem; background: var(--x-df); color: var(--x-tinta); font-weight: 600; box-shadow: var(--x-sombra-2); transition: background .2s; }
    .df-boton:hover { background: var(--x-df-2); color: var(--x-df-fondo); }
    .df-grupo { display: flex; gap: 1rem; align-items: flex-start; padding: 1.25rem; border-radius: .875rem; background: var(--x-noche-2); box-shadow: 0 0 0 1px var(--x-vidrio-borde); }
    .df-grupo ui-icon { flex: none; }
    .df-telefonos { width: min(78vw, 290px); aspect-ratio: 9 / 19.5; }
    .df-telefono { position: absolute; inset: 0; margin: 0; overflow: hidden; border-radius: 2.3rem; border: 8px solid var(--x-noche-2); background: var(--x-noche-2); box-shadow: 0 0 0 1px var(--x-vidrio-borde), 0 30px 70px -20px var(--x-df); opacity: 0; transform: translateY(14px) scale(.98); transition: opacity .7s, transform .7s cubic-bezier(.2,.8,.2,1); }
    .df-telefono img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
    .df-telefono.visible { opacity: 1; transform: none; z-index: 2; }
    .df-puntos { position: absolute; left: 0; right: 0; bottom: -3rem; display: flex; justify-content: center; }
    /* Área táctil de 44 px; el punto visible es el ::after. */
    .df-puntos button { display: grid; place-items: center; min-width: 2.75rem; height: 2.75rem; cursor: pointer; }
    .df-puntos button::after { content: ''; width: .55rem; height: .55rem; border-radius: 999px; background: var(--x-tinta); opacity: .3; transition: opacity .3s, width .3s; }
    .df-puntos button.activo::after { opacity: 1; width: 1.6rem; }
    .df-formulario { padding: 2rem; border-radius: 1rem; background: var(--x-noche-2); box-shadow: 0 0 0 1px var(--x-vidrio-borde), var(--x-sombra-3); }
    @media (prefers-reduced-motion: reduce) { .df-telefono { transition: none; } }
  `,
})
export class DriveFlow {
  protected readonly foto = 'https://images.unsplash.com/photo-1774177897765-2f209360a38d?w=2000&q=72&auto=format&fit=crop';
  protected readonly grupos = [
    { i: 'my_location', t: 'Ubicación y seguridad', d: 'GPS en vivo, rutas recorridas y alertas si la moto se mueve sin ti.' },
    { i: 'description', t: 'Papeles al día', d: 'SOAT, tecnomecánica, licencia, multas e impuestos, con aviso antes de que venzan.' },
    { i: 'build', t: 'Mantenimiento sin olvidos', d: 'Odómetro, gasolina y próximos servicios: te avisa cuándo le toca a tu moto.' },
  ];
  protected readonly capturas = [
    { src: '/marcas/driveflow/gps.webp', alt: 'DriveFlow: tu moto en el mapa con GPS en línea' },
    { src: '/marcas/driveflow/vehiculo.webp', alt: 'DriveFlow: SOAT, tecnomecánica y licencia al día' },
    { src: '/marcas/driveflow/inicio.webp', alt: 'DriveFlow: tus vehículos y próximos servicios' },
  ];
  protected readonly captura = signal(0);

  constructor() {
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const t = setInterval(() => this.captura.update((c) => (c + 1) % this.capturas.length), 3500);
      inject(DestroyRef).onDestroy(() => clearInterval(t));
    }
  }
}

@Component({
  selector: 'app-nosotros',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiButton, UiCtaBand, UiFeatureCard, UiSectionHeader],
  template: `
    <div class="page-container flex flex-col gap-space-xl py-space-xl lg:py-space-2xl">
      <ui-section-header [level]="1" eyebrow="Nosotros" title="Ingeniería colombiana para proteger y hacer crecer lo tuyo"
        subtitle="Start reúne seguridad electrónica, automatización con IA, finanzas personales y movilidad conectada bajo un mismo equipo." />
      <ul class="grid gap-space-md md:grid-cols-3">
        <li><ui-feature-card icon="verified" title="Equipos listos para conectar" text="Seleccionamos cada equipo, lo enviamos a todo el país y llega con su manual paso a paso para que lo instales tú mismo." /></li>
        <li><ui-feature-card icon="support_agent" title="Soporte que responde" text="Si algo no funciona, te ayudamos por WhatsApp o correo hasta que quede andando." /></li>
        <li><ui-feature-card icon="hub" title="Un solo aliado" text="Seguridad, automatización, finanzas y movilidad con la misma calidad y el mismo equipo detrás." /></li>
      </ul>
      <ui-cta-band eyebrow="Aliados y distribuidores" eyebrowIcon="handshake" title="Crezcamos juntos" text="Si quieres distribuir nuestros equipos o integrar nuestras soluciones en tu empresa, hablemos.">
        <a actions uiButton routerLink="/contacto">Escríbenos</a>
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
        <a [href]="whatsapp('Hola, quiero hablar con un asesor de Start.')" target="_blank" rel="noopener" class="flex min-h-11 items-center gap-space-sm text-body-md font-semibold text-fg underline underline-offset-4"><ui-icon name="chat" class="text-highlight" />WhatsApp {{ empresa.telefono }}</a>
        <a [href]="'mailto:' + empresa.correo" class="flex min-h-11 items-center gap-space-sm text-body-md text-fg"><ui-icon name="mail" class="text-highlight" />{{ empresa.correo }}</a>
        <p class="flex items-center gap-space-sm text-body-md text-fg"><ui-icon name="location_on" class="text-highlight" />{{ empresa.domicilio }}</p>
        <p class="text-body-sm text-fg-muted">{{ empresa.razonSocial }} · NIT {{ empresa.nit }}</p>
        <p class="flex items-center gap-space-sm text-body-md text-fg"><ui-icon name="schedule" class="text-highlight" />Lunes a viernes, 8:00 a 18:00</p>
      </div>
      <ui-card padding="lg" class="lg:col-span-7">
        <app-lead-form origen="portal_contacto" />
      </ui-card>
    </div>
  `,
})
export class Contacto {
  protected readonly empresa = EMPRESA;
  protected readonly whatsapp = whatsapp;
}
