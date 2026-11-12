import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiBreadcrumb } from '../../shared/ui';

interface Seccion {
  t: string;
  p: string[];
}
interface Doc {
  titulo: string;
  intro: string;
  secciones: Seccion[];
}

// Datos de la empresa: completar antes de publicar (NIT, domicilio y correo de datos personales).
const EMPRESA = 'Start IoT';
const NIT = '[NIT por confirmar]';
const DOMICILIO = '[domicilio por confirmar], Colombia';
const CORREO = 'datos@startiot.co';
const VERSION = '11 de noviembre de 2026';

const DOCS: Record<string, Doc> = {
  terminos: {
    titulo: 'Términos y condiciones',
    intro: `Estos términos regulan las compras en startiot.co, operado por ${EMPRESA} (NIT ${NIT}, ${DOMICILIO}). Al comprar aceptas estas condiciones, que se rigen por la Ley 1480 de 2011 (Estatuto del Consumidor) y demás normas colombianas.`,
    secciones: [
      { t: 'Productos y precios', p: [
        'Los precios están en pesos colombianos e incluyen IVA. El valor que se cobra es el que confirma el sistema al crear el pedido.',
        'Algunos productos se despachan desde bodegas de aliados logísticos (modelo de dropshipping). La disponibilidad se confirma al pagar; si un producto se agota te devolvemos el 100 % del valor.',
        'Los planes de rastreo son servicios de suscripción por equipo GPS y periodo elegido; inician cuando el equipo queda activo.',
      ] },
      { t: 'Pagos', p: [
        'Los pagos se procesan a través de Wompi (Bancolombia). No almacenamos datos de tarjetas.',
        'El pedido se confirma cuando la pasarela aprueba la transacción. Si es rechazada, el pedido no genera cobro.',
      ] },
      { t: 'Envíos', p: [
        'Enviamos a todo el territorio nacional con transportadoras aliadas. El tiempo estimado es de 2 a 7 días hábiles según el destino.',
        'Recibirás el número de guía en /pedido con tu código SIO-XXXXXXXX.',
      ] },
      { t: 'Garantía', p: [
        'Todos los equipos cuentan con la garantía legal de los artículos 7 y siguientes de la Ley 1480 de 2011. El término es el informado en la ficha del producto o, a falta de este, un año.',
        'La garantía no cubre daños por instalación no autorizada, manipulación, golpes o humedad fuera de las especificaciones del fabricante.',
      ] },
      { t: 'Retracto y reversión del pago', p: [
        'Tienes derecho de retracto dentro de los 5 días hábiles siguientes a la entrega (art. 47, Ley 1480). Ver la política de devoluciones.',
        'Puedes solicitar la reversión del pago en los casos del artículo 51 de la Ley 1480 dentro de los 5 días hábiles siguientes a que conozcas el hecho.',
      ] },
      { t: 'Instalación', p: [
        'La instalación profesional se coordina después de la entrega. Los instaladores pueden ser aliados certificados de la red Start IoT.',
      ] },
      { t: 'Quejas y reclamos', p: [
        `Escríbenos a soporte@startiot.co o por /contacto. Respondemos dentro de los 15 días hábiles. También puedes acudir a la Superintendencia de Industria y Comercio (www.sic.gov.co).`,
      ] },
    ],
  },
  privacidad: {
    titulo: 'Política de tratamiento de datos personales',
    intro: `${EMPRESA} (NIT ${NIT}) es responsable del tratamiento de tus datos conforme a la Ley 1581 de 2012 y el Decreto 1074 de 2015.`,
    secciones: [
      { t: 'Qué datos tratamos', p: [
        'Identificación y contacto (nombre, correo, celular, documento), dirección de entrega, historial de pedidos y pagos (sin datos de tarjeta), y datos técnicos de navegación.',
        'Si usas el configurador sobre tu propio espacio (fotos o videos de puertas, fachadas, garajes o vehículos), esos archivos se tratan solo para diseñar tu kit, nunca se publican y se eliminan a los 30 días.',
        'La ubicación de los equipos GPS se trata únicamente para prestar el servicio de rastreo contratado.',
      ] },
      { t: 'Para qué', p: [
        'Procesar y entregar tus pedidos, facturar, prestar soporte y garantía, prevenir fraude y, solo si lo autorizas, enviarte información comercial.',
      ] },
      { t: 'Con quién los compartimos', p: [
        'Encargados que nos ayudan a operar: pasarela de pagos (Wompi), operador logístico (Dropi y transportadoras), proveedor de nube (Google Cloud) y herramienta de gestión comercial. Todos con deber de confidencialidad.',
      ] },
      { t: 'Tus derechos', p: [
        'Conocer, actualizar, rectificar y suprimir tus datos, revocar la autorización y presentar quejas ante la Superintendencia de Industria y Comercio.',
        `Ejerce tus derechos escribiendo a ${CORREO}. Consultas: respuesta en 10 días hábiles; reclamos: 15 días hábiles.`,
      ] },
      { t: 'Cookies y analítica', p: [
        'Usamos almacenamiento local para el carrito y, solo con tu consentimiento, herramientas de analítica y publicidad (Google Analytics, Meta).',
      ] },
    ],
  },
  devoluciones: {
    titulo: 'Devoluciones, retracto y garantías',
    intro: 'Queremos que compres tranquilo. Así funcionan las devoluciones en Start IoT.',
    secciones: [
      { t: 'Derecho de retracto (5 días hábiles)', p: [
        'Puedes retractarte de la compra dentro de los 5 días hábiles siguientes a la entrega, sin dar razones (art. 47, Ley 1480 de 2011).',
        'El producto debe devolverse en el mismo estado en que lo recibiste, sin instalar y con sus accesorios. Los costos de transporte de la devolución corren por tu cuenta.',
        'Te devolvemos el dinero dentro de los 30 días calendario siguientes al ejercicio del retracto.',
        'No aplica a servicios ya prestados (planes de rastreo activados) ni a productos instalados a solicitud tuya.',
      ] },
      { t: 'Garantía', p: [
        'Si el equipo falla, escríbenos con tu código de pedido. Lo revisamos y lo reparamos, cambiamos o te devolvemos el dinero según la Ley 1480.',
      ] },
      { t: 'Cómo solicitarla', p: [
        'Escribe a soporte@startiot.co o en /contacto con tu código SIO-XXXXXXXX, el motivo y fotos del producto. Te enviamos las instrucciones de envío.',
      ] },
    ],
  },
};

/** /legal/terminos, /legal/privacidad, /legal/devoluciones. ponytail: texto en código; pasa a CMS si legal lo edita seguido. */
@Component({
  selector: 'app-legal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiBreadcrumb],
  template: `
    <article class="page-container flex max-w-3xl flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      <ui-breadcrumb [items]="[{ label: 'Inicio', link: '/' }, { label: d().titulo }]" />
      <header>
        <p class="eyebrow text-brand-text">Legal</p>
        <h1 class="mt-space-xs text-headline-xl-mobile text-fg md:text-headline-xl">{{ d().titulo }}</h1>
        <p class="mt-space-sm text-body-lg text-fg-muted">{{ d().intro }}</p>
      </header>
      @for (s of d().secciones; track s.t) {
        <section>
          <h2 class="text-headline-md text-fg">{{ s.t }}</h2>
          @for (p of s.p; track p) {
            <p class="mt-space-sm text-body-md text-fg-muted">{{ p }}</p>
          }
        </section>
      }
      <footer class="border-t border-line pt-space-md text-body-sm text-fg-subtle">
        Versión del {{ version }}. Ver también:
        <a routerLink="/legal/terminos" class="text-brand-text underline">términos</a> ·
        <a routerLink="/legal/privacidad" class="text-brand-text underline">privacidad</a> ·
        <a routerLink="/legal/devoluciones" class="text-brand-text underline">devoluciones</a>.
      </footer>
    </article>
  `,
})
export class Legal {
  /** data.doc de la ruta (withComponentInputBinding). */
  readonly doc = input<string>('terminos');
  protected readonly d = computed(() => DOCS[this.doc()] ?? DOCS['terminos']);
  protected readonly version = VERSION;
}
