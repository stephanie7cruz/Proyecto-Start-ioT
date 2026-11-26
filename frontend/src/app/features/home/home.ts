import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { ProductsService } from '../../core/services/products.service';
import { RouterLink } from '@angular/router';
import { LeadForm } from '../ecosistema/ecosistema';
import { momento, porPalabras } from '../../core/motion/gsap';
import { LogoMarca, UiFeatureCard, UiIcon, UiSectionHeader } from '../../shared/ui';

/** Lo que hoy se hace a mano y cómo queda automatizado (texto de la landing, no datos de negocio). */
const CAMBIOS = [
  { hoy: 'Digitas facturas y soportes uno por uno.', luego: 'La IA los lee, los valida y los registra en tu sistema.' },
  { hoy: 'Buscas un contrato entre carpetas y correos.', luego: 'Lo encuentras en segundos, con su historial y sus firmas.' },
  { hoy: 'Cotizas en Excel y respondes cuando puedes.', luego: 'Un agente cotiza y responde por WhatsApp, día y noche.' },
  { hoy: 'Armas el informe del mes copiando y pegando.', luego: 'El tablero se actualiza solo, con datos de hoy.' },
];

/**
 * /servicios — Start AI, la agencia: paleta legacy cobalto y cian sobre azul noche, IBM Plex Sans.
 * Voz de gerente a gerente: el dolor del papeleo manual y cómo queda automatizado. Los módulos salen del catálogo (base de datos).
 * La solicitud de diagnóstico crea el lead en el CRM con origen landing_saas (pipeline de software).
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LeadForm, LogoMarca, UiFeatureCard, UiIcon, UiSectionHeader],
  template: `
    <section class="hero-ai relative isolate overflow-hidden">
      <img [src]="foto" alt="" class="hero-foto" fetchpriority="high" />
      <div class="hero-velo" aria-hidden="true"></div>
      <div class="page-container grid items-center gap-space-xl py-space-2xl lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:py-28">
        <div class="flex flex-col gap-space-lg">
          <sio-logo marca="startai" [compacto]="true" class="h-9!" />
          <h1 class="titular max-w-[16ch] text-[2.6rem] leading-[1.03] font-semibold tracking-[-0.03em] text-balance text-[var(--x-tinta)] md:text-[4rem]">
            Tu equipo no se contrató para pasar papeles.
          </h1>
          <p class="max-w-[52ch] text-body-lg text-[var(--x-tinta-suave)]">
            Facturas digitadas a mano, contratos perdidos en el correo, cotizaciones en un Excel que nadie actualiza. Automatizamos tu gestión documental y tus procesos repetitivos con software e IA, a la medida de tu empresa.
          </p>
          <div class="flex flex-wrap gap-space-sm">
            <a href="#diagnostico" class="boton-ai"><ui-icon name="event_available" [size]="18" />Pide tu diagnóstico</a>
            <a routerLink="/products" class="boton-ai-borde"><ui-icon name="apps" [size]="18" />Ver módulos y precios</a>
          </div>
        </div>
        <ol class="cambios" aria-label="Del papeleo manual a la operación automatizada">
          @for (c of cambios; track c.hoy) {
            <li class="cambio">
              <p class="cambio-hoy"><ui-icon name="description" [size]="18" />{{ c.hoy }}</p>
              <p class="cambio-luego"><ui-icon name="bolt" [size]="18" />{{ c.luego }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <section id="modulos" class="page-container py-space-2xl">
      <ui-section-header title="Módulos" subtitle="Empieza por el que más te duele hoy. Se implementan por separado o juntos, y se conectan entre sí." />
      <ul class="mt-space-lg grid gap-space-md md:grid-cols-3">
        @for (m of modulos(); track m.idCatalogo) {
          <li><ui-feature-card [icon]="icono(m.category)" [title]="m.name" [text]="m.description" link="/products" linkLabel="Ver detalles" /></li>
        } @empty {
          <li class="text-body-md text-fg-muted md:col-span-3">Cargando módulos…</li>
        }
      </ul>
    </section>

    <section id="como-funciona" class="border-y border-line">
      <div class="page-container py-space-2xl">
        <ui-section-header title="Cómo trabajamos" subtitle="Así avanza cada proyecto en nuestro CRM, de la primera reunión al despliegue, y después lo mantenemos contigo." />
        <ol class="mt-space-lg grid gap-space-md sm:grid-cols-2 lg:grid-cols-3">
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
    .hero-ai { background: var(--x-ai-fondo); color: var(--x-tinta); }
    .hero-foto { position: absolute; inset: 0; z-index: -2; width: 100%; height: 100%; object-fit: cover; object-position: 70% 50%; }
    .hero-velo { position: absolute; inset: 0; z-index: -1; background: var(--x-ai-fondo); opacity: .76; }
    .boton-ai { display: inline-flex; align-items: center; gap: .45rem; height: 3rem; padding: 0 1.25rem; border-radius: .625rem; background: var(--x-ai); color: var(--x-tinta); font-weight: 600; transition: background .2s, color .2s; }
    .boton-ai:hover { background: var(--x-ai-claro); color: var(--x-ai-fondo); }
    .boton-ai-borde { display: inline-flex; align-items: center; gap: .45rem; height: 3rem; padding: 0 1.2rem; border-radius: .625rem; color: var(--x-tinta); font-weight: 600; box-shadow: 0 0 0 1px var(--x-vidrio-borde); }
    .boton-ai-borde:hover { box-shadow: 0 0 0 1px var(--x-tinta-suave); }
    .cambios { display: grid; gap: .75rem; }
    .cambio { display: grid; grid-template-columns: 1fr 1fr; border-radius: .875rem; overflow: hidden; box-shadow: 0 0 0 1px var(--x-vidrio-borde); }
    .cambio p { display: flex; gap: .6rem; align-items: flex-start; padding: 1rem 1.1rem; font-size: .9375rem; line-height: 1.45; }
    .cambio ui-icon { flex: none; margin-top: .1rem; }
    .cambio-hoy { background: var(--x-noche); color: var(--x-tinta-suave); }
    .cambio-luego { background: var(--x-ai); color: var(--x-tinta); font-weight: 500; }
    @media (max-width: 639px) { .cambio { grid-template-columns: 1fr; } }
  `,
})
export class HomeComponent {
  protected readonly cambios = CAMBIOS;
  protected readonly foto = 'https://images.unsplash.com/photo-1635859890085-ec8cb5466806?w=2000&q=72&auto=format&fit=crop';
  /** Los primeros módulos publicados del catálogo de Start AI (base de datos, en el orden del CRM). */
  protected readonly modulos = toSignal(
    inject(ProductsService).getProductosPublicados().pipe(map((r) => (r.data ?? []).slice(0, 3)), catchError(() => of([]))),
    { initialValue: [] },
  );
  protected icono(categoria: string): string {
    return ({ 'sistemas-integrales': 'smart_toy', 'gestion-operacion': 'account_tree', 'finanzas-cotizacion': 'request_quote', 'automatizacion-ia': 'bolt' } as Record<string, string>)[categoria] ?? 'apps';
  }
  protected readonly pasos = [
    { t: 'Toma de requerimientos', d: 'Una reunión para entender tu operación, tus procesos y lo que quieres automatizar.' },
    { t: 'Cotización', d: 'Te enviamos la oferta con alcance, historias de usuario y cotización de implementación y mensualidad.' },
    { t: 'Fase contractual', d: 'Firmamos NDA, contrato y acuerdo de pago antes de empezar a construir.' },
    { t: 'Desarrollo e implementación', d: 'Construimos, conectamos tus herramientas y capacitamos a tu equipo.' },
    { t: 'Despliegue', d: 'El sistema queda en producción y tu equipo lo opera desde el primer día.' },
    { t: 'Mantenimiento', d: 'Con la suscripción mensual lo monitoreamos, lo actualizamos y lo ajustamos a medida que tu operación crece.' },
  ];

  constructor() {
    // Momento de la agencia: el titular entra por palabras y las áreas sueltas se conectan al sistema.
    // El titular entra por palabras y la tabla del antes y el después llega fila por fila.
    momento((h) => {
      porPalabras(h, '.titular');
      h.gsap.from(h.raiz.querySelectorAll('.cambio'), { x: 24, opacity: 0, stagger: 0.12, duration: 0.8, delay: 0.3, ease: 'expo.out' });
    });
  }
}
