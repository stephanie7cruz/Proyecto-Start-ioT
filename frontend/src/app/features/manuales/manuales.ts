import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CATALOGO_LOCAL, TiendaService } from '../../core/services/tienda.service';
import { UiButton, UiIcon } from '../../shared/ui';
import { CATEGORIAS, cld } from '../personaliza/configurador.data';

interface Manual {
  categoria: string;
  icono: string;
  titulo: string;
  antes: string[];
  pasos: string[];
  consejos: string[];
}

/**
 * Guías de uso por tipo de equipo: el complemento de fidelización de cada compra (plan del 22 nov 2026).
 * Son guías generales; el manual del fabricante de cada modelo llega en la caja. ponytail: texto aquí,
 * pasar a /admin cuando haya un manual distinto por modelo.
 */
const MANUALES: Manual[] = [
  {
    categoria: 'GPS', icono: 'satellite_alt', titulo: 'Rastreadores GPS',
    antes: ['El rastreador, su cable o ramal y el manual del fabricante.', 'Una SIM con datos activa (si tu modelo la usa).', 'La app indicada en el manual de tu modelo, instalada en tu celular.'],
    pasos: [
      'Inserta la SIM con el equipo apagado, en la ranura que indica el manual.',
      'Conéctalo: los de encendedor u OBD van directo al puerto; los de cable van a la energía permanente del vehículo con su ramal.',
      'Espera a que las luces del equipo indiquen señal GPS y de celular (suele tardar unos minutos al aire libre).',
      'Registra el IMEI del equipo (está en la etiqueta) en la app y ponle el nombre de tu vehículo.',
      'Configura tus alertas: geocerca, velocidad, encendido y botón SOS si lo tienes.',
    ],
    consejos: ['Escóndelo donde no se vea pero con vista al cielo (bajo el tablero, no bajo metal).', 'Si conectas a la batería del vehículo, hazlo con el vehículo apagado.'],
  },
  {
    categoria: 'ACCESORIO', icono: 'cable', titulo: 'Accesorios del rastreador',
    antes: ['El rastreador ya conectado y reportando en la app.'],
    pasos: [
      'Apaga el vehículo antes de conectar cualquier accesorio.',
      'Conecta el accesorio al puerto del rastreador que indica el manual (micrófono, botón SOS, sensor o cámara).',
      'Ubícalo: el botón SOS al alcance del conductor; el micrófono cerca de la cabina; el sensor en su llanta o puerta.',
      'Prueba que funcione desde la app: una pulsación del SOS debe llegar como alerta.',
    ],
    consejos: ['Cada accesorio funciona con rastreadores compatibles: el configurador solo te muestra los que sirven.'],
  },
  {
    categoria: 'ACCESO', icono: 'key', titulo: 'Electroimán y control de acceso',
    antes: ['El electroimán con su platina, la fuente de poder, el teclado o los controles y el manual.', 'Un tomacorriente cerca de la puerta.'],
    pasos: [
      'Fija el electroimán en el marco superior de la puerta y la platina en la hoja, alineados cuando la puerta cierra.',
      'Conecta el electroimán a la fuente y la fuente al tomacorriente, siguiendo el diagrama del manual.',
      'Conecta el teclado, lector o receptor del control a la fuente.',
      'Programa las claves, tarjetas o controles como indica el manual (código maestro primero).',
      'Prueba abrir y cerrar varias veces antes de dejarlo en uso.',
    ],
    consejos: ['Deja un botón de salida por dentro: la puerta debe poder abrirse desde adentro siempre.', 'Guarda el código maestro en un lugar seguro.'],
  },
  {
    categoria: 'CERRADURA', icono: 'lock', titulo: 'Cerraduras electrónicas',
    antes: ['La cerradura, sus baterías y la plantilla de perforación del manual.'],
    pasos: [
      'Revisa que el grosor de tu puerta esté en el rango que indica el manual.',
      'Marca y perfora con la plantilla; monta el cuerpo de la cerradura y las dos caras.',
      'Pon las baterías y registra la clave o huella del administrador.',
      'Agrega las huellas, claves o tarjetas de tu familia o tu equipo.',
      'Si tiene app, vincúlala con tu celular por Bluetooth o wifi.',
    ],
    consejos: ['Cambia las baterías cuando la cerradura avise batería baja; casi todas traen llave mecánica de respaldo.'],
  },
  {
    categoria: 'TELEPORTERO', icono: 'doorbell', titulo: 'Teleporteros',
    antes: ['El monitor interior, el frente de calle, la fuente y el cable que indica el manual.'],
    pasos: [
      'Monta el frente de calle junto a la entrada, a la altura de la cara de quien timbra.',
      'Lleva el cable del frente de calle al monitor interior y conecta la fuente.',
      'Si abre la puerta, conecta la salida de apertura al electroimán o la chapa eléctrica.',
      'Si es wifi, vincula el monitor a la app para atender desde el celular.',
    ],
    consejos: ['Evita que el sol pegue directo en la cámara del frente de calle.'],
  },
  {
    categoria: 'CAMARA', icono: 'videocam', titulo: 'Cámaras',
    antes: ['La cámara, su adaptador, la tarjeta de memoria (si la usa) y la red wifi de tu casa o negocio.'],
    pasos: [
      'Instala la app de la cámara que indica el manual y crea tu cuenta.',
      'Enciende la cámara cerca del router y agrégala desde la app.',
      'Móntala en su lugar: que cubra la entrada y tenga buena señal wifi.',
      'Activa las alertas de movimiento y la grabación.',
    ],
    consejos: ['Cambia la clave que trae de fábrica.', 'Revisa la señal wifi en el sitio antes de perforar.'],
  },
];

@Component({
  selector: 'app-manuales',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiButton, UiIcon],
  template: `
    <div class="page-container flex flex-col gap-space-xl py-space-xl">
      <header class="flex flex-wrap items-end justify-between gap-space-md">
        <div>
          <h1 class="text-[32px] leading-tight font-bold text-fg">Manuales de uso</h1>
          <p class="mt-space-xs max-w-2xl text-body-lg text-fg-muted">
            Vienen con tu compra: guías paso a paso para conectar y usar tus equipos. El manual del fabricante de tu modelo también llega en la caja.
          </p>
        </div>
        <button uiButton variant="outline" type="button" class="print:hidden" (click)="imprimir()"><ui-icon name="print" />Imprimir</button>
      </header>

      <nav class="flex flex-wrap gap-space-xs print:hidden" aria-label="Tipos de equipo">
        @for (m of manuales; track m.categoria) {
          <a [href]="'#' + m.categoria.toLowerCase()" class="inline-flex h-10 items-center gap-1 rounded-full border border-line-strong bg-surface px-space-md text-label-md font-semibold text-fg hover:border-brand">
            <ui-icon [name]="m.icono" [size]="18" class="text-brand-text" />{{ m.titulo }}
          </a>
        }
      </nav>

      @for (m of manuales; track m.categoria) {
        <section [id]="m.categoria.toLowerCase()" class="scroll-mt-20 rounded-[16px] border border-line bg-surface p-space-lg shadow-elev-1 break-inside-avoid">
          <h2 class="flex items-center gap-space-sm text-headline-md text-fg"><ui-icon [name]="m.icono" class="text-highlight" />{{ m.titulo }}</h2>
          @if (productos()[m.categoria].length) {
            <ul class="mt-space-sm flex flex-wrap gap-space-xs" aria-label="Equipos de este tipo">
              @for (p of productos()[m.categoria]; track p.slug) {
                <li>
                  <a [routerLink]="['/producto', p.slug]" class="placa-clara flex items-center gap-1 rounded-full border border-line bg-surface p-0.5 pr-2 text-label-sm text-fg hover:border-brand">
                    <img [src]="cld(p.imagen, 96)" alt="" class="size-7 rounded-full bg-surface-2 object-contain" />{{ p.nombre }}
                  </a>
                </li>
              }
            </ul>
          }
          <div class="mt-space-md grid gap-space-lg md:grid-cols-[1fr_2fr]">
            <div>
              <h3 class="text-title-md text-fg">Antes de empezar</h3>
              <ul class="mt-space-xs flex list-disc flex-col gap-1 pl-5 text-body-md text-fg-muted">
                @for (a of m.antes; track a) { <li>{{ a }}</li> }
              </ul>
            </div>
            <div>
              <h3 class="text-title-md text-fg">Paso a paso</h3>
              <ol class="mt-space-xs flex flex-col gap-space-sm">
                @for (p of m.pasos; track p; let i = $index) {
                  <li class="flex gap-space-sm text-body-md text-fg">
                    <span class="tnum grid size-7 shrink-0 place-items-center rounded-full bg-action text-label-md font-bold text-white">{{ i + 1 }}</span>{{ p }}
                  </li>
                }
              </ol>
              <ul class="mt-space-md flex flex-col gap-1">
                @for (c of m.consejos; track c) {
                  <li class="flex items-start gap-space-xs text-body-sm text-fg-muted"><ui-icon name="lightbulb" [size]="18" class="text-highlight" />{{ c }}</li>
                }
              </ul>
            </div>
          </div>
        </section>
      }

      <p class="text-body-md text-fg-muted print:hidden">
        ¿Te quedó alguna duda? <a routerLink="/contacto" class="text-brand-text underline">Escríbenos</a> y te ayudamos por chat.
      </p>
    </div>
  `,
})
export class Manuales {
  protected readonly manuales = MANUALES;
  protected readonly cld = cld;
  private readonly catalogo = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });
  /** Los productos publicados de cada tipo, para que cada quien encuentre el suyo. */
  protected readonly productos = computed(() =>
    Object.fromEntries(CATEGORIAS.map((c) => [c.value, this.catalogo().filter((p) => p.categoria === c.value)])),
  );

  protected imprimir(): void {
    window.print();
  }
}
