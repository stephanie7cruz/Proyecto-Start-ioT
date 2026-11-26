import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Producto, TiendaService } from '../../core/services/tienda.service';
import { UiButton, UiIcon } from '../../shared/ui';
import { CATEGORIAS, cld, nombreCategoria, nombreVisible, requisitosDe } from '../personaliza/configurador.data';

interface Guia {
  categoria: string;
  icono: string;
  titulo: string;
  antes: string[];
  pasos: string[];
  consejos: string[];
}

/**
 * Plantilla del manual por tipo de equipo. El manual de cada producto (/manuales/:slug) es su plantilla + lo que
 * el producto necesita para funcionar + sus datos: si el producto sale del catálogo, su manual sale con él.
 * ponytail: plantillas aquí; pasar a /admin cuando haya un manual distinto por modelo.
 */
const MANUALES: Guia[] = [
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
  {
    categoria: 'SENSOR', icono: 'sensors', titulo: 'Sensores',
    antes: ['El sensor, sus pilas o su fuente y el panel de alarma o la app que lo recibe.'],
    pasos: [
      'Agrega el sensor al panel de alarma o a la app con el botón de emparejar que indica el manual.',
      'Pruébalo antes de fijarlo: abre la puerta o pasa frente a él y revisa que llegue la alerta.',
      'Fíjalo: el de puerta, con las dos piezas alineadas; el de movimiento, a unos 2 m de altura mirando la zona a vigilar.',
      'Elige en la app a quién avisa y en qué horario.',
    ],
    consejos: ['No apuntes un sensor de movimiento al sol directo ni a árboles que se mueven con el viento.'],
  },
  {
    categoria: 'ALARMA', icono: 'notifications_active', titulo: 'Alarmas y sirenas',
    antes: ['El panel o la sirena, su fuente o batería y la SIM o el wifi que indica el manual.'],
    pasos: [
      'Conecta el panel a la energía y espera a que encienda su batería de respaldo.',
      'Vincúlalo a la app o regístrale los números a los que debe llamar.',
      'Empareja los sensores y la sirena con el panel.',
      'Arma y desarma la alarma desde la app para probarla.',
    ],
    consejos: ['Ubica el panel en un lugar escondido y la sirena en lo alto, a la vista.'],
  },
  {
    categoria: 'COMPLEMENTO', icono: 'extension', titulo: 'Complementos',
    antes: ['El equipo principal al que acompaña este complemento.'],
    pasos: [
      'Revisa en el manual del equipo principal dónde va este complemento.',
      'Conéctalo con el equipo principal apagado.',
      'Enciende el equipo y confirma en la app que lo reconoce.',
    ],
    consejos: ['Las memorias se formatean desde la app de la cámara la primera vez.'],
  },
];

const plantilla = (categoria: string) => MANUALES.find((m) => m.categoria === categoria) ?? MANUALES[MANUALES.length - 1];
const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * /manuales — buscador de manuales (patrón de centro de ayuda: buscar primero, ley de Jakob). Cada producto
 * publicado tiene su manual; si el producto sale del catálogo, su manual sale con él.
 */
@Component({
  selector: 'app-manuales',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiIcon],
  template: `
    <div class="page-container flex max-w-3xl flex-col gap-space-lg py-space-xl">
      <header class="text-center">
        <h1 class="text-[32px] leading-tight font-bold text-fg">Manuales de uso</h1>
        <p class="mt-space-xs text-body-lg text-fg-muted">Busca tu equipo y sigue su guía paso a paso.</p>
      </header>

      <label class="relative block">
        <span class="sr-only">Buscar manual por nombre del equipo</span>
        <ui-icon name="search" class="pointer-events-none absolute top-1/2 left-space-md -translate-y-1/2 text-fg-muted" />
        <input
          type="search"
          class="h-14 w-full rounded-full border border-line-strong bg-surface pr-space-md pl-12 text-body-lg text-fg shadow-elev-1 outline-none focus:border-brand focus:ring-4 focus:ring-focus"
          placeholder="Ej: GPS, cámara, cerradura…"
          [value]="q()"
          (input)="q.set($any($event.target).value)"
          autofocus
        />
      </label>

      <div class="flex flex-wrap justify-center gap-space-xs" role="group" aria-label="Filtrar por tipo">
        <button type="button" class="chip" [class.activo]="!cat()" (click)="cat.set('')">Todos</button>
        @for (c of categorias(); track c.value) {
          <button type="button" class="chip" [class.activo]="cat() === c.value" (click)="cat.set(cat() === c.value ? '' : c.value)">{{ c.label }}</button>
        }
      </div>

      <p class="text-body-sm text-fg-muted" aria-live="polite">{{ resultados().length }} manual{{ resultados().length === 1 ? '' : 'es' }}</p>
      <ul class="flex flex-col divide-y divide-line overflow-hidden rounded-[16px] border border-line bg-surface">
        @for (p of resultados(); track p.slug) {
          <li>
            <a [routerLink]="['/manuales', p.slug]" class="flex items-center gap-space-md p-space-md transition-colors hover:bg-surface-2">
              <span class="placa-clara grid size-14 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-2">
                @if (p.imagen) { <img [src]="cld(p.imagen, 120)" alt="" class="size-full object-contain p-1 mix-blend-multiply" /> }
                @else { <ui-icon [name]="icono(p.categoria)" [size]="26" class="text-fg-subtle" /> }
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-title-md text-fg">{{ nombreVisible(p.nombre) }}</span>
                <span class="block text-body-sm text-fg-muted">{{ nombreCategoria(p.categoria) }}</span>
              </span>
              <ui-icon name="chevron_right" class="text-fg-subtle" />
            </a>
          </li>
        } @empty {
          <li class="p-space-lg text-center text-body-md text-fg-muted">
            No encontramos «{{ q() }}». Prueba con el tipo de equipo, por ejemplo «cámara».
          </li>
        }
      </ul>
    </div>
  `,
  styles: `
    .chip { height: 36px; padding: 0 14px; border-radius: 9999px; border: 1px solid var(--sys-border-strong, var(--sys-border-subtle)); background: var(--sys-bg-surface); color: var(--sys-text-primary); font-size: 14px; font-weight: 600; cursor: pointer; }
    .chip.activo { border-color: transparent; background-image: var(--gradient-action); color: var(--p-white); }
  `,
})
export class Manuales {
  protected readonly cld = cld;
  protected readonly nombreCategoria = nombreCategoria;
  protected readonly nombreVisible = nombreVisible;
  private readonly catalogo = toSignal(inject(TiendaService).productos$, { initialValue: [] as Producto[] });
  protected readonly q = signal('');
  protected readonly cat = signal('');
  /** Solo los tipos que tienen productos: menos opciones (Hick). */
  protected readonly categorias = computed(() => CATEGORIAS.filter((c) => c.value !== 'COMPLEMENTO' && this.catalogo().some((p) => p.categoria === c.value)));
  protected readonly resultados = computed(() => {
    const q = sinTildes(this.q().trim());
    return this.catalogo().filter(
      (p) =>
        (!this.cat() || p.categoria === this.cat()) &&
        (!q || sinTildes(p.nombre + ' ' + nombreCategoria(p.categoria) + ' ' + p.specs.join(' ')).includes(q)),
    );
  });
  protected icono = (c: string) => plantilla(c).icono;
}

/** /manuales/:slug — el manual de un producto: plantilla de su tipo + lo que el producto necesita y sus datos. */
@Component({
  selector: 'app-manual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiButton, UiIcon],
  template: `
    <div class="page-container flex max-w-3xl flex-col gap-space-lg py-space-xl">
      <a routerLink="/manuales" class="inline-flex items-center gap-1 self-start text-label-md text-brand-text print:hidden"><ui-icon name="arrow_back" [size]="18" />Todos los manuales</a>
      @if (producto(); as p) {
        @let m = guia();
        <header class="flex items-center gap-space-md">
          <span class="placa-clara grid size-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-2">
            @if (p.imagen) { <img [src]="cld(p.imagen, 240)" [alt]="p.nombre" class="size-full object-contain p-2 mix-blend-multiply" /> }
            @else { <ui-icon [name]="m.icono" [size]="40" class="text-fg-subtle" /> }
          </span>
          <div class="min-w-0">
            <p class="text-label-md font-semibold text-highlight">Manual de uso · {{ nombreCategoria(p.categoria) }}</p>
            <h1 class="text-headline-lg leading-tight text-fg">{{ nombreVisible(p.nombre) }}</h1>
          </div>
        </header>

        <details class="rounded-[14px] border border-line bg-surface p-space-md" open>
          <summary class="cursor-pointer text-title-md text-fg">Antes de empezar</summary>
          <ul class="mt-space-sm flex list-disc flex-col gap-1 pl-5 text-body-md text-fg-muted">
            @for (a of m.antes; track a) { <li>{{ a }}</li> }
            @for (r of requisitos(); track r.slug) {
              <li><a [routerLink]="['/manuales', r.slug]" class="text-brand-text underline">{{ nombreVisible(r.nombre) }}</a>: lo necesita para funcionar.</li>
            }
          </ul>
        </details>

        <section>
          <h2 class="text-title-lg text-fg">Paso a paso</h2>
          <ol class="mt-space-sm flex flex-col gap-space-sm">
            @for (paso of m.pasos; track paso; let i = $index) {
              <li class="flex gap-space-sm text-body-lg text-fg">
                <span class="tnum grid size-8 shrink-0 place-items-center rounded-full bg-action text-label-md font-bold text-white">{{ i + 1 }}</span>{{ paso }}
              </li>
            }
          </ol>
        </section>

        @if (p.specs.length) {
          <section>
            <h2 class="text-title-md text-fg">Datos del equipo</h2>
            <ul class="mt-space-xs flex flex-wrap gap-1">
              @for (s of p.specs; track s) { <li class="rounded-full bg-surface-2 px-2 py-0.5 text-label-sm text-fg-muted">{{ s }}</li> }
            </ul>
          </section>
        }

        <ul class="flex flex-col gap-1">
          @for (c of m.consejos; track c) {
            <li class="flex items-start gap-space-xs text-body-md text-fg-muted"><ui-icon name="lightbulb" [size]="18" class="text-highlight" />{{ c }}</li>
          }
        </ul>

        <div class="flex flex-wrap gap-space-sm print:hidden">
          <button uiButton variant="outline" type="button" (click)="imprimir()"><ui-icon name="print" />Imprimir</button>
          <a uiButton variant="ghost" [routerLink]="['/producto', p.slug]">Ver el producto</a>
          <a uiButton variant="ghost" routerLink="/contacto">¿Dudas? Escríbenos</a>
        </div>
      } @else if (cargado()) {
        <div class="rounded-[16px] border border-line bg-surface p-space-xl text-center">
          <h1 class="text-headline-md text-fg">Este manual ya no está disponible</h1>
          <p class="mt-space-xs text-body-md text-fg-muted">El equipo salió del catálogo. Busca otro en los manuales.</p>
          <a uiButton class="mt-space-md" routerLink="/manuales">Buscar un manual</a>
        </div>
      }
    </div>
  `,
})
export class Manual {
  /** /manuales/:slug (withComponentInputBinding). */
  readonly slug = input('');
  protected readonly cld = cld;
  protected readonly nombreCategoria = nombreCategoria;
  protected readonly nombreVisible = nombreVisible;
  private readonly catalogo$ = inject(TiendaService).productos$;
  private readonly catalogo = toSignal(this.catalogo$, { initialValue: null });
  protected readonly cargado = computed(() => this.catalogo() !== null);
  protected readonly producto = computed(() => this.catalogo()?.find((p) => p.slug === this.slug().toLowerCase()) ?? null);
  protected readonly guia = computed(() => plantilla(this.producto()?.categoria ?? ''));
  protected readonly requisitos = computed(() => {
    const p = this.producto();
    return p ? requisitosDe(p, this.catalogo() ?? []) : [];
  });

  constructor() {
    const titulo = inject(Title);
    effect(() => {
      const p = this.producto();
      if (p) titulo.setTitle('Manual de ' + p.nombre + ' | Start IoT');
    });
  }

  protected imprimir(): void {
    window.print();
  }
}
