import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LeadForm } from '../ecosistema/ecosistema';
import { UiButton, UiCard, UiFeatureCard, UiIcon, UiSectionHeader } from '../../shared/ui';

/**
 * /servicios — Start AI: consultoría y venta de software. Con el sistema de diseño del portal (antes SCSS legacy).
 * La solicitud de diagnóstico crea el lead en el CRM con origen landing_saas (pipeline de software).
 */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LeadForm, UiButton, UiCard, UiFeatureCard, UiIcon, UiSectionHeader],
  template: `
    <section class="border-b border-line bg-surface">
      <div class="page-container grid items-center gap-space-xl py-space-2xl lg:grid-cols-[1.2fr_1fr] lg:py-24">
        <div class="flex flex-col gap-space-lg">
          <h1 class="text-headline-xl-mobile text-balance text-fg md:text-headline-xl">Ordenamos tu operación con software e inteligencia artificial</h1>
          <p class="max-w-xl text-body-lg text-fg-muted">
            Consultoría, módulos listos y desarrollo a la medida para que tu equipo venda, cotice y cobre sin hojas de cálculo sueltas.
          </p>
          <div class="flex flex-wrap gap-space-sm">
            <a uiButton size="lg" href="#diagnostico"><ui-icon name="event_available" />Pide un diagnóstico</a>
            <a uiButton size="lg" variant="outline" routerLink="/billing"><ui-icon name="request_quote" />Cotiza en línea</a>
          </div>
        </div>
        <ol class="grid gap-space-sm" aria-label="Qué resolvemos">
          @for (r of resuelve; track r.t) {
            <li class="flex items-start gap-space-md rounded-lg border border-line bg-surface-2 p-space-md">
              <span class="grid size-10 shrink-0 place-items-center rounded-md bg-brand text-on-brand"><ui-icon [name]="r.i" /></span>
              <span>
                <span class="block text-title-md text-fg">{{ r.t }}</span>
                <span class="block text-body-sm text-fg-muted">{{ r.d }}</span>
              </span>
            </li>
          }
        </ol>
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

    <section id="como-funciona" class="border-y border-line bg-surface-2">
      <div class="page-container py-space-2xl">
        <ui-section-header title="Cómo trabajamos" subtitle="De la primera conversación a tu equipo usando el sistema." />
        <ol class="mt-space-lg grid gap-space-md md:grid-cols-3">
          @for (p of pasos; track p.t; let i = $index) {
            <li class="flex flex-col gap-space-sm rounded-lg border border-line bg-surface p-space-lg">
              <span class="tnum grid size-10 place-items-center rounded-full bg-brand text-title-md font-bold text-on-brand">{{ i + 1 }}</span>
              <p class="text-title-lg text-fg">{{ p.t }}</p>
              <p class="text-body-md text-fg-muted">{{ p.d }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <section id="diagnostico" class="page-container py-space-2xl">
      <ui-card padding="lg" class="mx-auto grid max-w-5xl gap-space-lg md:grid-cols-2">
        <div>
          <h2 class="text-headline-md text-fg">Pide tu diagnóstico</h2>
          <p class="mt-space-xs text-body-md text-fg-muted">
            Cuéntanos cómo trabaja tu equipo hoy. Un arquitecto de soluciones revisa tu caso y te contacta en menos de un día hábil con una propuesta.
          </p>
          <a routerLink="/billing" class="mt-space-md inline-flex items-center gap-1 text-label-md text-brand-text underline underline-offset-4">
            ¿Ya sabes qué módulos quieres? Cotiza en línea<ui-icon name="arrow_forward" [size]="16" />
          </a>
        </div>
        <app-lead-form origen="landing_saas" boton="Pedir diagnóstico" gracias="¡Listo! Te contactamos en menos de un día hábil." />
      </ui-card>
    </section>
  `,
})
export class HomeComponent {
  protected readonly resuelve = [
    { i: 'hub', t: 'Ventas en un solo lugar', d: 'Leads, cotizaciones y seguimiento sin perder clientes entre chats.' },
    { i: 'smart_toy', t: 'Atención 24/7 por WhatsApp', d: 'Agentes de IA que responden y califican oportunidades.' },
    { i: 'monitoring', t: 'Números claros', d: 'Costos, márgenes y flujo de caja al día.' },
  ];
  protected readonly modulos = [
    { i: 'smart_toy', t: 'NEXUS', d: 'CRM con IA, agentes para WhatsApp y asignación automática de leads.' },
    { i: 'request_quote', t: 'Ledger', d: 'Cotizaciones, costos y flujo de caja conectados con tus ventas.' },
    { i: 'account_tree', t: 'Nucleus', d: 'Proyectos, tareas y recursos con seguimiento en tiempo real.' },
  ];
  protected readonly pasos = [
    { t: 'Diagnóstico', d: 'Revisamos tu operación, encontramos los cuellos de botella y definimos la hoja de ruta.' },
    { t: 'Implementación', d: 'Configuramos los módulos, conectamos tus herramientas y capacitamos a tu equipo.' },
    { t: 'Mejora continua', d: 'Medimos, ajustamos procesos y sumamos módulos cuando el negocio lo pide.' },
  ];
}
