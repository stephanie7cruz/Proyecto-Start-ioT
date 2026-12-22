import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { Producto, TiendaService, imagenDe } from '../../core/services/tienda.service';
import { whatsapp } from '../../core/brand/empresa';
import { UiBreadcrumb, UiButton, UiChip, UiEmptyState, UiField, UiIcon, UiInput, UiProduct, UiProductCard } from '../../shared/ui';
import { ACTIVOS, CATEGORIAS, cld, nombreCategoria, nombreVisible } from '../personaliza/configurador.data';

/** Ruta /tienda/:categoria → valor de producto.categoria ("accesorios" queda por compatibilidad con enlaces viejos). */
const deRuta = (c: string) => (c === 'accesorios' ? 'ACCESORIO' : c.toUpperCase());

export function aTarjeta(p: Producto): UiProduct {
  const activo = ACTIVOS.find((a) => p.activos.includes(a.id));
  return {
    slug: p.slug,
    nombre: nombreVisible(p.nombre),
    imagen: cld(p.imagen, 640),
    categoria: nombreCategoria(p.categoria),
    precio: p.precio,
    compatibilidad: p.activos.map((a) => ACTIVOS.find((x) => x.id === a)?.nombre).filter(Boolean).slice(0, 2).join(' · '),
    compatibilidadIcon: activo?.icono,
    spec: p.specs.slice(0, 2).join(' · '),
    // Sin stock propio dice «Bajo pedido», nunca «Disponible»: la entrega se confirma al pedir. Se puede pedir igual
    // (disponible: false deshabilitaría el botón de la tarjeta).
    stock: { label: p.bajoPedido ? 'Bajo pedido' : 'Disponible', disponible: true },
  };
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const nombreActivo = (id: string) => ACTIVOS.find((a) => a.id === id)?.nombre ?? id;

/** /tienda y /tienda/:categoria (gps | accesorios). Filtro por activo y búsqueda en el cliente: el catálogo es pequeño. */
@Component({
  selector: 'app-tienda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiBreadcrumb, UiButton, UiChip, UiEmptyState, UiField, UiIcon, UiInput, UiProductCard],
  styles: `
    .titulo-tienda { max-width: 30ch; font-size: clamp(2rem, 4vw, 3.25rem); line-height: 1.08; font-weight: 600; letter-spacing: -0.025em; text-wrap: balance; }
    .ayuda-kit { display: flex; gap: .75rem; align-items: flex-start; max-width: 22rem; padding: 1rem 1.1rem; border-radius: .875rem; background: var(--color-surface); box-shadow: 0 0 0 1px var(--color-line); color: var(--color-fg); font-size: .9375rem; line-height: 1.4; transition: box-shadow .2s; }
    .ayuda-kit:hover { box-shadow: 0 0 0 1px var(--x-iot); }
    .ayuda-kit ui-icon { color: var(--x-iot); flex: none; }
    .ayuda-kit strong { display: block; }
    .ayuda-kit span { color: var(--color-fg-muted); }
    .ayuda-kit strong { color: var(--color-fg); }
    .tira { display: flex; gap: 1.25rem; overflow-x: auto; padding: .25rem .25rem 1rem; scrollbar-width: thin; }
    .tira-item { flex: none; display: flex; flex-direction: column; align-items: center; gap: .5rem; width: 6.5rem; font-size: .875rem; font-weight: 500; color: var(--color-fg); text-align: center; }
    .tira-img { width: 5.5rem; height: 5.5rem; border-radius: 1rem; object-fit: cover; box-shadow: 0 0 0 1px var(--color-line); transition: box-shadow .2s, transform .2s; }
    .tira-item:hover .tira-img { transform: translateY(-2px); }
    .tira-item.activa .tira-img { box-shadow: 0 0 0 2px var(--x-iot); }
    .tira-item.activa { color: var(--x-iot); }
    /* Celular: categorías más compactas para que los productos aparezcan antes. */
    @media (max-width: 639px) { .tira { gap: .75rem; padding-bottom: .5rem; } .tira-item { width: 4.75rem; font-size: .8125rem; } .tira-img { width: 4rem; height: 4rem; } }
  `,
  template: `
    <div class="page-container flex flex-col gap-space-lg py-space-xl lg:py-space-2xl">
      <ui-breadcrumb [items]="migas()" />
      <div class="flex flex-col justify-between gap-space-md lg:flex-row lg:items-end">
        <h1 class="titulo-tienda text-fg">
          {{ encabezado().titulo }}<span class="text-fg-muted max-sm:hidden"> {{ encabezado().texto }}</span>
        </h1>
        <a routerLink="/personaliza" class="ayuda-kit">
          <ui-icon name="view_in_ar" [size]="22" />
          <span><strong>¿No sabes qué necesitas?</strong>Arma tu kit en 3D y te decimos qué va en cada punto.</span>
        </a>
      </div>

      <nav aria-label="Categorías" class="tira">
        @for (c of categorias(); track c.value) {
          <a [routerLink]="c.value ? ['/tienda', c.value] : ['/tienda']" class="tira-item" [class.activa]="c.value === catActiva()" [attr.aria-current]="c.value === catActiva() ? 'page' : null">
            <img [src]="c.img" alt="" width="88" height="88" class="tira-img" />
            <span>{{ c.label }}</span>
          </a>
        }
      </nav>

      <div class="flex flex-col gap-space-md rounded-lg border border-line bg-surface p-space-md">
        <div class="flex flex-col gap-space-md md:flex-row md:items-center">
          <ui-field for="buscar" icon="search" class="md:w-80">
            <input uiInput withIcon id="buscar" type="search" placeholder="Buscar por nombre o función" aria-label="Buscar productos"
              [value]="q()" (input)="q.set($any($event.target).value)" />
          </ui-field>
        </div>
        <div class="flex gap-space-xs max-sm:-mx-space-md max-sm:overflow-x-auto max-sm:px-space-md max-sm:pb-1 sm:flex-wrap [&>*]:shrink-0" role="group" aria-label="Para qué lo necesitas">
          @for (a of activos; track a.id) {
            <button uiChip type="button" [icon]="a.icono" [selected]="activo() === a.id" [attr.aria-pressed]="activo() === a.id"
              (click)="activo.set(activo() === a.id ? '' : a.id)">{{ a.nombre }}</button>
          }
        </div>
      </div>

      @if (tienda.catalogoCaido()) {
        <ui-empty-state icon="cloud_off" title="No pudimos cargar la tienda" text="Es un problema de conexión de nuestro lado, no de tu búsqueda. Inténtalo de nuevo en un momento.">
          <button uiButton type="button" (click)="tienda.recargar()"><ui-icon name="refresh" [size]="18" />Reintentar</button>
          <a uiButton variant="outline" [href]="whatsapp('Hola, quiero comprar en la tienda de Start y la página no carga.')" target="_blank" rel="noopener"><ui-icon name="chat" [size]="18" />Pedir por WhatsApp</a>
        </ui-empty-state>
      } @else if (cargando()) {
        <p class="text-body-md text-fg-muted" aria-live="polite">Cargando productos…</p>
      } @else {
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
  /** ?q=camara: lo que se buscó en el navbar. */
  readonly busqueda = input<string>(undefined, { alias: 'q' });

  protected readonly router = inject(Router);
  private readonly cart = inject(CartService);
  protected readonly tienda = inject(TiendaService);
  protected readonly whatsapp = whatsapp;
  private readonly catalogo = toSignal(this.tienda.productos$, { initialValue: null });
  protected readonly cargando = computed(() => this.catalogo() === null);
  private readonly productos = computed(() => this.catalogo() ?? []);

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
      PLATAFORMA: 'Plataformas de rastreo, licencias y SIM para que tu GPS reporte.',
    };
    return c
      ? { titulo: c.label + '.', texto: textos[c.value] ?? 'Equipos probados en Colombia. Envío a todo el país.' }
      : { titulo: 'Tienda.', texto: 'Todo para proteger tu casa, tu negocio y tus vehículos. Se venden bajo pedido: te confirmamos la fecha de entrega.' };
  });
  protected readonly migas = computed(() =>
    this.categoria()
      ? [{ label: 'Inicio', link: '/' }, { label: 'Tienda', link: '/tienda' }, { label: this.encabezado().titulo.replace(/\.$/, '') }]
      : [{ label: 'Inicio', link: '/' }, { label: 'Tienda' }],
  );
  protected readonly categorias = computed(() => [
    { value: '', label: 'Todo', img: '/categorias/mas.svg' },
    ...CATEGORIAS.filter((c) => c.value !== 'COMPLEMENTO' && this.productos().some((p) => p.categoria === c.value)).map((c) => ({ value: c.value.toLowerCase(), label: c.label, img: imagenDe(c.value) })),
  ]);
  protected readonly catActiva = computed(() => {
    const c = this.categoria() ?? '';
    return c === 'accesorios' ? 'accesorio' : c;
  });
  /** Fijo por slug: si dependiera del índice cambiaría al llegar la API y NgOptimizedImage lanza NG02953 (corta el render). */
  protected readonly prioritarios = new Set<string>();
  protected readonly activos = ACTIVOS;
  protected readonly q = signal('');
  protected readonly activo = signal('');
  protected readonly agregado = signal('');

  protected readonly lista = computed(() => {
    const cat = this.categoria();
    const q = sinTildes(this.q().trim());
    // Primero lo que tiene foto real: la tienda no abre con ilustraciones de categoría.
    const conFoto = (p: Producto) => (p.imagen.startsWith('/categorias/') ? 1 : 0);
    return this.productos().filter(
      (p) =>
        (!cat || p.categoria === deRuta(cat)) &&
        (!this.activo() || p.activos.includes(this.activo())) &&
        // Sin tildes ("camara" = "cámara") y también por categoría y dónde se usa ("moto", "control de acceso").
        (!q || sinTildes([p.nombre, p.descripcion, p.specs.join(' '), nombreCategoria(p.categoria), ...p.activos.map(nombreActivo)].join(' ')).includes(q)),
    ).sort((a, b) => conFoto(a) - conFoto(b));
  });

  protected tarjeta = aTarjeta;

  constructor() {
    effect(() => {
      const p = this.para();
      if (p && ACTIVOS.some((a) => a.id === p)) this.activo.set(p);
    });
    effect(() => {
      const b = this.busqueda();
      if (b !== undefined) this.q.set(b);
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
