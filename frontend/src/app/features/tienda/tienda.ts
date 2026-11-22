import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { CATALOGO_LOCAL, Producto, TiendaService } from '../../core/services/tienda.service';
import { UiBreadcrumb, UiButton, UiChip, UiEmptyState, UiField, UiIcon, UiInput, UiProduct, UiProductCard, UiSegmented } from '../../shared/ui';
import { ACTIVOS, CATEGORIAS, cld, nombreCategoria } from '../personaliza/configurador.data';

/** Ruta /tienda/:categoria → valor de producto.categoria ("accesorios" queda por compatibilidad con enlaces viejos). */
const deRuta = (c: string) => (c === 'accesorios' ? 'ACCESORIO' : c.toUpperCase());

export function aTarjeta(p: Producto): UiProduct {
  const activo = ACTIVOS.find((a) => p.activos.includes(a.id));
  return {
    slug: p.slug,
    nombre: p.nombre,
    imagen: cld(p.imagen, 640),
    categoria: nombreCategoria(p.categoria),
    precio: p.precio,
    compatibilidad: p.activos.map((a) => ACTIVOS.find((x) => x.id === a)?.nombre).filter(Boolean).slice(0, 2).join(' · '),
    compatibilidadIcon: activo?.icono,
    spec: p.specs.slice(0, 2).join(' · '),
  };
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const nombreActivo = (id: string) => ACTIVOS.find((a) => a.id === id)?.nombre ?? id;

/** /tienda y /tienda/:categoria (gps | accesorios). Filtro por activo y búsqueda en el cliente: el catálogo es pequeño. */
@Component({
  selector: 'app-tienda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiBreadcrumb, UiButton, UiChip, UiEmptyState, UiField, UiIcon, UiInput, UiProductCard, UiSegmented],
  template: `
    <div class="page-container flex flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      <ui-breadcrumb [items]="migas()" />
      <div class="flex flex-col justify-between gap-space-md lg:flex-row lg:items-end">
        <div>
          <h1 class="mt-space-xs text-headline-xl-mobile text-fg md:text-headline-xl">{{ encabezado().titulo }}</h1>
          <p class="mt-space-xs max-w-2xl text-body-lg text-fg-muted">{{ encabezado().texto }}</p>
        </div>
        <a uiButton variant="outline" routerLink="/personaliza"><ui-icon name="shield" [size]="18" />Crea tu escudo</a>
      </div>

      <div class="flex flex-col gap-space-md rounded-lg border border-line bg-surface p-space-md">
        <div class="flex flex-col gap-space-md md:flex-row md:items-center">
          <ui-segmented label="Categoría" [items]="categorias()" [value]="(categoria() ?? '') === 'accesorios' ? 'accesorio' : (categoria() ?? '')" (valueChange)="irA($event)" />
          <ui-field for="buscar" icon="search" class="md:ml-auto md:w-72">
            <input uiInput withIcon id="buscar" type="search" placeholder="Buscar por nombre o función" aria-label="Buscar productos"
              [value]="q()" (input)="q.set($any($event.target).value)" />
          </ui-field>
        </div>
        <div class="flex flex-wrap gap-space-xs" role="group" aria-label="Para qué lo necesitas">
          @for (a of activos; track a.id) {
            <button uiChip type="button" [icon]="a.icono" [selected]="activo() === a.id" [attr.aria-pressed]="activo() === a.id"
              (click)="activo.set(activo() === a.id ? '' : a.id)">{{ a.nombre }}</button>
          }
        </div>
      </div>

      <p class="text-body-sm text-fg-subtle" aria-live="polite">{{ lista().length }} producto(s)</p>

      @if (lista().length) {
        <ul class="grid gap-space-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          @for (p of lista(); track p.slug) {
            <li [style.view-transition-name]="'p-' + p.slug">
              <ui-product-card [product]="tarjeta(p)" [priority]="prioritarios.has(p.slug)" (add)="agregar(p)" (info)="router.navigate(['/producto', p.slug])" />
            </li>
          }
        </ul>
      } @else {
        <ui-empty-state icon="search_off" title="Sin resultados" text="Prueba con otra categoría o quita los filtros.">
          <button uiButton variant="outline" type="button" (click)="limpiar()">Quitar filtros</button>
        </ui-empty-state>
      }

      @if (agregado()) {
        <div role="status" class="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-space-sm rounded-lg border border-line bg-surface p-space-md shadow-elev-3">
          <ui-icon name="check_circle" class="text-success" />
          <span class="flex-1 text-body-md text-fg">{{ agregado() }} quedó en tu carrito.</span>
          <a uiButton size="sm" routerLink="/carrito">Ver carrito</a>
        </div>
      }
    </div>
  `,
})
export class Tienda {
  /** Parámetro de ruta :categoria (withComponentInputBinding). */
  readonly categoria = input<string>();
  /** ?para=personas: filtro inicial por lo que quieres proteger. */
  readonly para = input<string>();

  protected readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly productos = toSignal(inject(TiendaService).productos$, { initialValue: CATALOGO_LOCAL });

  /** Solo las categorías con productos publicados, para no llevar a páginas vacías. */
  /** Título y texto según la categoría (antes siempre "Hardware homologado"). */
  protected readonly encabezado = computed(() => {
    const c = this.categoria() ? CATEGORIAS.find((x) => x.value === deRuta(this.categoria()!)) : undefined;
    const textos: Record<string, string> = {
      GPS: 'Rastreadores para carros, motos, camiones, personas y mascotas. Te llegan listos para conectar, con su manual.',
      ACCESORIO: 'Botón SOS, micrófono, ramales y sensores que se conectan a tu GPS.',
      ACCESO: 'Electroimanes, controles remotos y teclados para abrir puertas de casa u oficina.',
      CAMARA: 'Cámaras para tu vehículo, casa o negocio.',
      ALARMA: 'Alarmas y sensores para avisarte cuando algo pasa.',
      CORTE: 'Relés para apagar el motor a distancia.',
    };
    return c
      ? { titulo: c.label, texto: textos[c.value] ?? 'Equipos probados en Colombia. Envío a todo el país.' }
      : { titulo: 'Tienda de seguridad electrónica', texto: 'Rastreo GPS, control de acceso, accesorios y sensores probados en Colombia. Envío a todo el país.' };
  });
  protected readonly migas = computed(() =>
    this.categoria()
      ? [{ label: 'Inicio', link: '/' }, { label: 'Tienda', link: '/tienda' }, { label: this.encabezado().titulo }]
      : [{ label: 'Inicio', link: '/' }, { label: 'Tienda' }],
  );
  protected readonly categorias = computed(() => [
    { value: '', label: 'Todo' },
    ...CATEGORIAS.filter((c) => c.value !== 'COMPLEMENTO' && this.productos().some((p) => p.categoria === c.value)).map((c) => ({ value: c.value.toLowerCase(), label: c.label })),
  ]);
  /** Fijo por slug: si dependiera del índice cambiaría al llegar la API y NgOptimizedImage lanza NG02953 (corta el render). */
  protected readonly prioritarios = new Set(CATALOGO_LOCAL.slice(0, 4).map((p) => p.slug));
  protected readonly activos = ACTIVOS;
  protected readonly q = signal('');
  protected readonly activo = signal('');
  protected readonly agregado = signal('');

  protected readonly lista = computed(() => {
    const cat = this.categoria();
    const q = sinTildes(this.q().trim());
    return this.productos().filter(
      (p) =>
        (!cat || p.categoria === deRuta(cat)) &&
        (!this.activo() || p.activos.includes(this.activo())) &&
        // Sin tildes ("camara" = "cámara") y también por categoría y dónde se usa ("moto", "control de acceso").
        (!q || sinTildes([p.nombre, p.descripcion, p.specs.join(' '), nombreCategoria(p.categoria), ...p.activos.map(nombreActivo)].join(' ')).includes(q)),
    );
  });

  protected tarjeta = aTarjeta;

  constructor() {
    effect(() => {
      const p = this.para();
      if (p && ACTIVOS.some((a) => a.id === p)) this.activo.set(p);
    });
  }

  protected irA(cat: string): void {
    this.router.navigate(cat ? ['/tienda', cat] : ['/tienda']);
  }

  protected limpiar(): void {
    this.q.set('');
    this.activo.set('');
    this.irA('');
  }

  protected agregar(p: Producto): void {
    this.cart.add({ slug: p.slug, nombre: p.nombre, precio: p.precio, imagen: p.imagen });
    this.agregado.set(p.nombre);
    setTimeout(() => this.agregado.set(''), 4000);
  }
}
