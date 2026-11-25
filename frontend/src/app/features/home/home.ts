import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LeadForm } from '../ecosistema/ecosistema';
import { ESCRITORIO, momento, porPalabras } from '../../core/motion/gsap';
import { UiButton, UiFeatureCard, UiIcon, UiSectionHeader } from '../../shared/ui';

/** Las piezas sueltas de una operación y dónde quedan en el diagrama (%, sobre un lienzo 100×100). */
const NODOS = [
  { id: 'whatsapp', icono: 'chat', nombre: 'WhatsApp', x: 19, y: 18 },
  { id: 'ventas', icono: 'handshake', nombre: 'Ventas', x: 19, y: 50 },
  { id: 'cotizacion', icono: 'request_quote', nombre: 'Cotizaciones', x: 19, y: 82 },
  { id: 'facturas', icono: 'receipt_long', nombre: 'Facturación', x: 81, y: 18 },
  { id: 'inventario', icono: 'inventory_2', nombre: 'Inventario', x: 81, y: 50 },
  { id: 'reportes', icono: 'monitoring', nombre: 'Reportes', x: 81, y: 82 },
] as const;

/**
 * /servicios — Start AI, la agencia (docs/IDENTIDAD_LINEAS.md): azul marino, dorado, Plus Jakarta Sans,
 * voz de gerente a gerente. Momento propio: «la operación se conecta» — las piezas sueltas de la
 * operación se unen al sistema con líneas doradas a medida que bajas.
 * La solicitud de diagnóstico crea el lead en el CRM con origen landing_saas (pipeline de software).
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LeadForm, UiButton, UiFeatureCard, UiIcon, UiSectionHeader],
  template: `
    <section class="relative overflow-hidden border-b border-line">
      <div class="page-container grid items-center gap-space-xl py-space-2xl lg:grid-cols-2 lg:py-28">
        <div class="flex flex-col gap-space-lg">
          <p class="flex items-center gap-space-xs text-label-md font-semibold text-brand-text">
            <svg viewBox="0 0 24 24" class="size-5 fill-current" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" /></svg>Start AI
          </p>
          <h1 class="titular max-w-[14ch] text-[2.6rem] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance text-fg md:text-[4.25rem]">
            Automatizamos tu operación con software e IA.
          </h1>
          <p class="max-w-xl text-body-lg text-fg-muted">
            Ventas, cotizaciones, facturas y WhatsApp en un solo sistema. Te decimos qué automatizar primero y lo dejamos funcionando.
          </p>
          <div class="flex flex-wrap gap-space-sm">
            <a uiButton size="lg" href="#diagnostico"><ui-icon name="event_available" />Pide un diagnóstico</a>
            <a uiButton size="lg" variant="outline" routerLink="/products"><ui-icon name="apps" />Ver módulos</a>
          </div>
        </div>

        <!-- Momento de la agencia: la operación se conecta (líneas doradas hacia el centro) -->
        <div class="conexion relative mx-auto aspect-square w-full max-w-[34rem]" aria-label="Tus áreas, conectadas a un solo sistema" role="img">
          <svg class="absolute inset-0 size-full" viewBox="0 0 100 100" aria-hidden="true">
            @for (n of nodos; track n.id) {
              <line class="hilo" [attr.x1]="n.x" [attr.y1]="n.y" x2="50" y2="50" pathLength="1" />
            }
          </svg>
          <div class="nucleo absolute top-1/2 left-1/2 grid size-[30%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full">
            <span class="text-center">
              <svg viewBox="0 0 24 24" class="mx-auto size-9 fill-current text-brand-text" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" /></svg>
              <span class="mt-1 block text-label-md font-bold text-fg">Tu sistema</span>
            </span>
          </div>
          @for (n of nodos; track n.id) {
            <span
              class="nodo absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-space-xs rounded-full px-space-sm py-space-xs text-label-md font-semibold whitespace-nowrap text-fg"
              [style.left.%]="n.x"
              [style.top.%]="n.y"
            >
              <ui-icon [name]="n.icono" [size]="18" class="text-brand-text" />{{ n.nombre }}
            </span>
          }
        </div>
      </div>
    </section>

    <section id="modulos" class="page-container py-space-2xl">
      <ui-section-header title="Módulos" subtitle="Se implementan por separado o juntos, conectados entre sí." />
      <ul class="mt-space-lg grid gap-space-md md:grid-cols-3">
        @for (m of modulos; track m.t) {
          <li><ui-feature-card [icon]="m.i" [title]="m.t" [text]="m.d" link="/products" linkLabel="Ver detalles" /></li>
        }
      </ul>
    </section>

    <section id="como-funciona" class="border-y border-line">
      <div class="page-container py-space-2xl">
        <ui-section-header title="Cómo trabajamos" subtitle="Así avanza cada proyecto en nuestro CRM, de la primera reunión al despliegue." />
        <ol class="mt-space-lg grid gap-space-md sm:grid-cols-2 lg:grid-cols-5">
          @for (p of pasos; track p.t; let i = $index) {
            <li class="flex flex-col gap-space-sm border-t-2 border-brand pt-space-md">
              <span class="tnum text-headline-md font-extrabold text-brand-text">{{ i + 1 }}</span>
              <p class="text-title-lg text-fg">{{ p.t }}</p>
              <p class="text-body-md text-fg-muted">{{ p.d }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <section id="diagnostico" class="page-container py-space-2xl">
      <div class="mx-auto grid max-w-5xl gap-space-lg rounded-[20px] border border-line bg-surface p-space-lg md:grid-cols-2 md:p-space-xl">
        <div>
          <h2 class="text-headline-md font-extrabold tracking-[-0.02em] text-fg">Pide tu diagnóstico</h2>
          <p class="mt-space-xs text-body-md text-fg-muted">
            Cuéntanos cómo trabaja tu equipo hoy. Un arquitecto de soluciones revisa tu caso y te contacta en menos de un día hábil con una propuesta.
          </p>
          <a routerLink="/billing" class="mt-space-md inline-flex items-center gap-1 text-label-md text-brand-text underline underline-offset-4">
            ¿Ya sabes qué módulos quieres? Cotiza en línea<ui-icon name="arrow_forward" [size]="16" />
          </a>
        </div>
        <app-lead-form origen="landing_saas" boton="Pedir diagnóstico" gracias="¡Listo! Te contactamos en menos de un día hábil." />
      </div>
    </section>
  `,
  styles: `
    .hilo { stroke: var(--brand-primary); stroke-width: 0.45; stroke-linecap: round; opacity: 0.85; }
    .nucleo {
      background: radial-gradient(circle, color-mix(in srgb, var(--brand-primary) 22%, transparent), transparent 70%);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--brand-primary) 55%, transparent);
    }
    .nodo {
      background: color-mix(in srgb, var(--color-surface) 92%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--brand-primary) 40%, transparent);
    }
    @media (max-width: 639px) { .nodo { font-size: 0.7rem; padding: 0.25rem 0.5rem; } }
  `,
})
export class HomeComponent {
  protected readonly nodos = NODOS;
  protected readonly modulos = [
    { i: 'smart_toy', t: 'NEXUS', d: 'CRM con IA, agentes para WhatsApp y asignación automática de leads.' },
    { i: 'request_quote', t: 'Ledger', d: 'Cotizaciones, costos y flujo de caja conectados con tus ventas.' },
    { i: 'account_tree', t: 'Nucleus', d: 'Proyectos, tareas y recursos con seguimiento en tiempo real.' },
  ];
  protected readonly pasos = [
    { t: 'Toma de requerimientos', d: 'Una reunión para entender tu operación, tus procesos y lo que quieres automatizar.' },
    { t: 'Cotización', d: 'Te enviamos la oferta con alcance, historias de usuario y cotización de implementación y mensualidad.' },
    { t: 'Fase contractual', d: 'Firmamos NDA, contrato y acuerdo de pago antes de empezar a construir.' },
    { t: 'Desarrollo e implementación', d: 'Construimos, conectamos tus herramientas y capacitamos a tu equipo.' },
    { t: 'Despliegue', d: 'El sistema queda en producción, con tu equipo operándolo y nuestro soporte.' },
  ];

  constructor() {
    // Momento de la agencia: el titular entra por palabras y las áreas sueltas se conectan al sistema.
    momento((h) => {
      const { gsap, raiz } = h;
      const tl = gsap.timeline();
      const titular = porPalabras(h, '.titular');
      if (titular) tl.add(titular, 0);
      const hilos = raiz.querySelectorAll('.hilo');
      const nodos = raiz.querySelectorAll('.nodo');
      // Las áreas llegan dispersas y giradas (la operación suelta) y se acomodan en su sitio.
      tl.from(
        nodos,
        {
          x: () => gsap.utils.random(-90, 90),
          y: () => gsap.utils.random(-70, 70),
          rotation: () => gsap.utils.random(-25, 25),
          opacity: 0,
          duration: 1,
          stagger: 0.08,
          ease: 'expo.out',
        },
        0.3,
      );
      tl.from(raiz.querySelector('.nucleo'), { scale: 0.4, opacity: 0, duration: 0.8, ease: 'back.out(1.8)' }, 0.5);
      // Los hilos dorados se trazan uno a uno desde cada área hacia el centro.
      tl.fromTo(hilos, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.55, stagger: 0.12, ease: 'power2.inOut' }, 1.0);
      tl.to(raiz.querySelector('.nucleo'), { scale: 1.08, duration: 0.3, yoyo: true, repeat: 1, ease: 'power2.out' });
      // En escritorio, al bajar, los hilos laten en secuencia: la información fluye.
      gsap.matchMedia().add(ESCRITORIO, () => {
        gsap.to(hilos, {
          opacity: 0.35,
          stagger: { each: 0.15, repeat: -1, yoyo: true },
          duration: 0.9,
          ease: 'sine.inOut',
          scrollTrigger: { trigger: raiz.querySelector('.conexion'), start: 'top 70%', toggleActions: 'play pause resume pause' },
        });
      });
    });
  }
}
