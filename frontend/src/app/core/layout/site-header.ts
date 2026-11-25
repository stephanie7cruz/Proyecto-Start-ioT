import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { CartService } from '../cart/cart.service';
import { CopPipe, UiIcon } from '../../shared/ui';
import { environment } from '../../../environments/environment';

interface Enlace {
  label: string;
  link?: string;
  href?: string;
  query?: Record<string, string>;
  fragment?: string;
}
interface Seccion {
  id: string;
  label: string;
  /** Color de la línea: un punto encendido junto al nombre en el panel. */
  tono: 'iot' | 'ai' | 'ed' | 'df';
  grandes: { titulo: string; enlaces: Enlace[] };
  columnas: { titulo: string; enlaces: Enlace[] }[];
  /** Lo que ya existe y se puede ver o comprar: llena el ancho del panel con imagen. */
  destacados: { titulo: string; detalle: string; imagen: string; link?: string; href?: string; fragment?: string; slug?: string }[];
}

const EDIFICA = `${environment.edificaUrl}/login?redirect=${encodeURIComponent('/checkout?ref=STARTIOT')}&ref=STARTIOT`;

/** El mapa del portal paraguas: una entrada por línea, como el menú de Apple (ley de Jakob). */
const SECCIONES: Seccion[] = [
  {
    id: 'seguridad', label: 'Seguridad', tono: 'iot',
    grandes: { titulo: 'Start IoT', enlaces: [
      { label: 'Personaliza tu kit', link: '/personaliza' },
      { label: 'Toda la tienda', link: '/tienda' },
      { label: 'Rastreadores GPS', link: '/tienda/gps' },
      { label: 'Cámaras', link: '/tienda/camara' },
      { label: 'Cerraduras y candados', link: '/tienda/cerradura' },
      { label: 'Alarmas y sensores', link: '/tienda/alarma' },
    ] },
    columnas: [
      { titulo: 'Protege', enlaces: [
        { label: 'Carro y camioneta', link: '/personaliza', query: { activo: 'carro' } },
        { label: 'Moto', link: '/personaliza', query: { activo: 'moto' } },
        { label: 'Casa y apartamento', link: '/personaliza', query: { activo: 'casa' } },
        { label: 'Finca', link: '/personaliza', query: { activo: 'finca' } },
        { label: 'Mascotas', link: '/personaliza', query: { activo: 'mascotas' } },
        { label: 'Hogar inteligente', link: '/tienda/ia' },
      ] },
      { titulo: 'Empresas', enlaces: [
        { label: 'Flotas y logística', link: '/personaliza', query: { activo: 'flotas' } },
        { label: 'Personal en ruta', link: '/personaliza', query: { activo: 'personas' } },
        { label: 'Oficina o local', link: '/personaliza', query: { activo: 'negocio' } },
        { label: 'Instaladores y empresas de seguridad', link: '/contacto' },
      ] },
      { titulo: 'Soporte', enlaces: [
        { label: 'Manuales de uso', link: '/manuales' },
        { label: 'Sigue tu pedido', link: '/pedido' },
        { label: 'Mi cuenta', link: '/cuenta' },
        { label: 'Garantía y devoluciones', link: '/legal/devoluciones' },
        { label: 'Contacto', link: '/contacto' },
      ] },
    ],
    destacados: [
      { titulo: 'Configurador 3D', detalle: 'Ve dónde va cada equipo', imagen: '/categorias/gps.svg', link: '/personaliza' },
      { titulo: 'Cámara solar 2 lentes WiFi', detalle: 'Exterior, sin cables', imagen: '/categorias/camara.svg', slug: 'd1878097' },
      { titulo: 'Cerradura inteligente', detalle: 'Huella, clave y app', imagen: '/categorias/cerradura.svg', slug: 'd2011062' },
    ],
  },
  {
    id: 'automatizacion', label: 'Automatización', tono: 'ai',
    grandes: { titulo: 'Start AI', enlaces: [
      { label: 'Servicios', link: '/servicios' },
      { label: 'Componentes', link: '/products' },
      { label: 'NEXUS', link: '/products' },
      { label: 'Cotiza en línea', link: '/billing' },
    ] },
    columnas: [
      { titulo: 'Lo que construimos', enlaces: [
        { label: 'Agentes de IA para WhatsApp', link: '/servicios' },
        { label: 'MCP e integraciones', link: '/servicios' },
        { label: 'Flujos n8n', link: '/servicios' },
        { label: 'Analítica de negocio', link: '/servicios' },
      ] },
      { titulo: 'Hablemos', enlaces: [{ label: 'Agenda un diagnóstico', link: '/contacto' }] },
    ],
    destacados: [
      { titulo: 'NEXUS', detalle: 'CRM con IA, agentes y leads', imagen: '/categorias/ia.svg', link: '/products' },
      { titulo: 'Cotiza en línea', detalle: 'Arma tu propuesta', imagen: '/categorias/mas.svg', link: '/billing' },
    ],
  },
  {
    id: 'edifica', label: 'Edifica', tono: 'ed',
    grandes: { titulo: 'Finanzas con IA', enlaces: [
      { label: 'Conoce Edifica', link: '/', fragment: 'edifica' },
      { label: 'Descarga la app', href: EDIFICA },
    ] },
    columnas: [{ titulo: 'Tu beneficio', enlaces: [{ label: 'Llegas con el código STARTIOT', href: EDIFICA }] }],
    destacados: [
      { titulo: 'Tu patrimonio', detalle: 'Inicio de la app', imagen: '/marcas/edifica/inicio.webp', link: '/', fragment: 'edifica' },
      { titulo: 'Cuentas conectadas', detalle: 'Bancos y tarjetas', imagen: '/marcas/edifica/home-dashboard_cuatro_cuentas.webp', link: '/', fragment: 'edifica' },
      { titulo: 'Metas', detalle: 'Ahorra con un plan', imagen: '/marcas/edifica/metas.webp', link: '/', fragment: 'edifica' },
    ],
  },
  {
    id: 'driveflow', label: 'DriveFlow', tono: 'df',
    grandes: { titulo: 'Tu moto, conectada', enlaces: [
      { label: 'Conoce DriveFlow', link: '/', fragment: 'driveflow' },
      { label: 'Únete a la lista de espera', link: '/', fragment: 'driveflow' },
    ] },
    columnas: [{ titulo: 'En la app', enlaces: [{ label: 'GPS y navegación', link: '/', fragment: 'driveflow' }, { label: 'SOAT y tecnomecánica', link: '/', fragment: 'driveflow' }] }],
    destacados: [
      { titulo: 'Documentos al día', detalle: 'SOAT, tecnomecánica, licencia', imagen: '/marcas/driveflow/vehiculo.webp', link: '/', fragment: 'driveflow' },
      { titulo: 'GPS en línea', detalle: 'Encendido y apagado remoto', imagen: '/marcas/driveflow/gps.webp', link: '/', fragment: 'driveflow' },
    ],
  },
];

/**
 * Navbar del paraguas Start (plan 3): barra sólida y delgada con una entrada por línea; al pasar el cursor
 * (o con Enter) se despliega un panel a todo el ancho: enlaces grandes a la izquierda y columnas pequeñas al lado.
 * Buscador y carrito a la derecha. En móvil: pantalla completa con acordeón. Esc cierra todo.
 */
@Component({
  selector: 'app-site-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopPipe, RouterLink, UiIcon],
  template: `
    <header class="barra" (mouseleave)="cerrarPronto()" [class.abierta]="abierto() || buscando()">
      <nav class="fila" aria-label="Principal">
        <a routerLink="/" class="logo" aria-label="Start, inicio" (mouseenter)="cerrarPronto()">
          <img [src]="logo" alt="" width="96" height="40" class="logo-img h-8 w-auto" />
        </a>
        <ul class="entradas">
          @for (s of secciones; track s.id) {
            <li (mouseenter)="abrir(s.id)">
              <button type="button" class="entrada" [class.activa]="abierto() === s.id" [attr.aria-expanded]="abierto() === s.id"
                [attr.aria-controls]="'panel-' + s.id" (click)="alternar(s.id)" (focus)="abrir(s.id)">{{ s.label }}</button>
            </li>
          }
        </ul>
        <div class="acciones">
          <button type="button" class="icono" aria-label="Buscar (Ctrl K)" (click)="abrirBuscador()" (mouseenter)="cerrarPronto()"><ui-icon name="search" [size]="20" /></button>
          <a routerLink="/carrito" class="icono bolsa" [attr.aria-label]="'Carrito: ' + count() + ' productos, ' + (total() | cop)" (mouseenter)="cerrarPronto()">
            <ui-icon name="shopping_bag" [size]="20" />
            @if (count()) { <span class="globo tnum">{{ count() }}</span> }
          </a>
          <a routerLink="/cuenta" class="icono solo-escritorio" aria-label="Mi cuenta" (mouseenter)="cerrarPronto()"><ui-icon name="person" [size]="20" /></a>
          <button type="button" class="icono solo-movil" [attr.aria-label]="movil() ? 'Cerrar menú' : 'Abrir menú'" [attr.aria-expanded]="movil()" (click)="movil.set(!movil())">
            <ui-icon [name]="movil() ? 'close' : 'menu'" [size]="22" />
          </button>
        </div>
      </nav>

      <!-- Panel de escritorio: a todo el ancho, del color de la barra -->
      @if (seccion(); as s) {
        <div class="panel max-lg:hidden" [id]="'panel-' + s.id" (mouseenter)="mantener()">
          <div class="panel-in">
            <div class="col-grande">
              <p class="titulo-col"><span class="punto" [class]="'t-' + s.tono"></span>{{ s.grandes.titulo }}</p>
              <ul>
                @for (e of s.grandes.enlaces; track e.label; let i = $index) {
                  <li [style.--i]="i">
                    @if (e.href) { <a [href]="e.href" class="grande">{{ e.label }}</a> }
                    @else { <a [routerLink]="e.link" [queryParams]="e.query" [fragment]="e.fragment" class="grande" (click)="cerrar()">{{ e.label }}</a> }
                  </li>
                }
              </ul>
            </div>
            @for (c of s.columnas; track c.titulo; let j = $index) {
              <div class="col-chica">
                <p class="titulo-col">{{ c.titulo }}</p>
                <ul>
                  @for (e of c.enlaces; track e.label; let i = $index) {
                    <li [style.--i]="i + 2 + j">
                      @if (e.href) { <a [href]="e.href" class="chico">{{ e.label }}</a> }
                      @else { <a [routerLink]="e.link" [queryParams]="e.query" [fragment]="e.fragment" class="chico" (click)="cerrar()">{{ e.label }}</a> }
                    </li>
                  }
                </ul>
              </div>
            }
            <ul class="destacados" aria-label="Destacados">
              @for (d of s.destacados; track d.titulo; let i = $index) {
                <li [style.--i]="i + 3">
                  @if (d.href) {
                    <a [href]="d.href" class="destacado"><span class="d-img"><img [src]="d.imagen" alt="" loading="lazy" /></span><strong>{{ d.titulo }}</strong><span>{{ d.detalle }}</span></a>
                  } @else {
                    <a [routerLink]="d.slug ? ['/producto', d.slug] : d.link" [fragment]="d.fragment" class="destacado" (click)="cerrar()">
                      <span class="d-img"><img [src]="d.imagen" alt="" loading="lazy" /></span><strong>{{ d.titulo }}</strong><span>{{ d.detalle }}</span>
                    </a>
                  }
                </li>
              }
            </ul>
          </div>
        </div>
      }

      <!-- Buscador -->
      @if (buscando()) {
        <div class="panel" (mouseenter)="mantener()">
          <form role="search" class="panel-in buscador" (submit)="buscar($event, q.value)">
            <ui-icon name="search" [size]="26" class="text-[var(--x-tinta-suave)]" />
            <input #q type="search" name="q" placeholder="Buscar en Start: GPS, cámara, cerradura…" aria-label="Buscar en la tienda" class="campo" />
            <button type="button" class="icono" aria-label="Cerrar buscador" (click)="cerrar()"><ui-icon name="close" [size]="20" /></button>
          </form>
        </div>
      }

      <!-- Móvil: pantalla completa con acordeón -->
      @if (movil()) {
        <div class="movil lg:hidden">
          <ul>
            @for (s of secciones; track s.id) {
              <li class="item-movil">
                <button type="button" class="grande-movil" [attr.aria-expanded]="abiertoMovil() === s.id" (click)="abiertoMovil.set(abiertoMovil() === s.id ? null : s.id)">
                  <span class="flex items-center gap-3"><span class="punto" [class]="'t-' + s.tono"></span>{{ s.label }}</span>
                  <ui-icon [name]="abiertoMovil() === s.id ? 'expand_less' : 'expand_more'" />
                </button>
                @if (abiertoMovil() === s.id) {
                  <ul class="sub-movil">
                    @for (e of s.grandes.enlaces.concat(s.columnas[0]?.enlaces ?? []); track e.label) {
                      <li>
                        @if (e.href) { <a [href]="e.href">{{ e.label }}</a> }
                        @else { <a [routerLink]="e.link" [queryParams]="e.query" [fragment]="e.fragment" (click)="movil.set(false)">{{ e.label }}</a> }
                      </li>
                    }
                  </ul>
                }
              </li>
            }
            <li class="item-movil"><a routerLink="/cuenta" class="grande-movil" (click)="movil.set(false)">Mi cuenta</a></li>
            <li class="item-movil"><a routerLink="/contacto" class="grande-movil" (click)="movil.set(false)">Soporte</a></li>
          </ul>
        </div>
      }
    </header>
    <!-- Velo: oscurece la página mientras hay un panel abierto -->
    @if (abierto() || buscando()) { <div class="velo max-lg:hidden" (click)="cerrar()" (mouseenter)="cerrarPronto()" aria-hidden="true"></div> }
  `,
  styles: `
    :host { display: contents; }
    .barra { position: sticky; top: 0; z-index: 60; background: var(--x-noche); color: var(--x-tinta-suave); box-shadow: 0 1px 0 var(--x-vidrio-borde); }
    .fila { display: flex; align-items: center; gap: .5rem; height: 3.25rem; width: min(100% - 2rem, 1080px); margin-inline: auto; }
    .logo { display: flex; align-items: center; padding-right: .75rem; }
    .logo-img { filter: brightness(0) invert(1); opacity: .92; }
    .col-grande { flex: none; } .col-grande .grande { white-space: nowrap; }
    .col-chica { flex: none; max-width: 12.5rem; }
    .destacados { display: flex; gap: 1rem; margin-left: auto; min-width: 0; }
    .destacado { display: flex; flex-direction: column; gap: .2rem; width: 10rem; font-size: .8125rem; color: var(--x-tinta-suave); }
    .destacado strong { margin-top: .5rem; font-size: .9375rem; font-weight: 600; color: var(--x-tinta); }
    .d-img { display: grid; place-items: center; height: 9rem; overflow: hidden; border-radius: .75rem; background: var(--x-noche-2); box-shadow: 0 0 0 1px var(--x-vidrio-borde), var(--x-sombra-2); transition: transform .3s; }
    .d-img img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
    .destacado:hover .d-img { transform: translateY(-3px); }
    @media (max-width: 1535px) { .destacados li:nth-child(n+3) { display: none; } }
    @media (max-width: 1279px) { .destacados li:nth-child(n+2) { display: none; } }
    .entradas { display: none; flex: 1; justify-content: center; gap: clamp(1rem, 3vw, 2.75rem); align-items: center; }
    @media (min-width: 1024px) { .entradas { display: flex; } }
    .entrada { display: inline-flex; align-items: center; height: 3.25rem; padding: 0 .55rem; font-size: .875rem; font-weight: 500; letter-spacing: .01em; color: var(--x-tinta-suave); cursor: pointer; transition: color .2s; }
    .entrada:hover, .entrada.activa { color: var(--x-tinta); }
    .acciones { display: flex; align-items: center; gap: .15rem; margin-left: auto; }
    @media (min-width: 1024px) { .acciones { margin-left: .75rem; } }
    .icono { position: relative; display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 999px; color: var(--x-tinta-suave); cursor: pointer; transition: color .2s, background .2s; }
    .icono:hover { color: var(--x-tinta); background: var(--x-vidrio); }
    @media (min-width: 1024px) { .solo-movil { display: none; } }
    @media (max-width: 1023px) { .solo-escritorio { display: none; } }
    .globo { position: absolute; top: .25rem; right: .15rem; min-width: 1.05rem; height: 1.05rem; padding: 0 .25rem; border-radius: 999px; background: var(--x-tinta); color: var(--x-noche); font-size: .6875rem; font-weight: 700; display: grid; place-items: center; box-shadow: var(--x-relieve); }
    :focus-visible { outline: 2px solid var(--x-reactor); outline-offset: 2px; border-radius: .5rem; }

    .panel { position: absolute; left: 0; right: 0; top: 100%; background: var(--x-noche); border-top: 1px solid var(--x-vidrio-borde); box-shadow: var(--x-sombra-3); animation: baja .32s cubic-bezier(.2,.8,.2,1) both; }
    .panel-in { display: flex; gap: clamp(1.75rem, 3.2vw, 3.25rem); width: min(100% - 2rem, 1240px); margin-inline: auto; padding: 2.5rem 0 3.5rem; }
    .titulo-col { display: flex; align-items: center; gap: .5rem; margin-bottom: .9rem; font-size: .75rem; color: var(--x-tinta-suave); }
    .col-grande ul { display: flex; flex-direction: column; gap: .35rem; }
    .col-chica ul { display: flex; flex-direction: column; gap: .55rem; }
    .grande { font-family: 'IBM Plex Sans', var(--font-sans); font-size: 1.375rem; font-weight: 600; letter-spacing: -.015em; color: var(--x-tinta); transition: color .2s; }
    .chico { font-size: .875rem; font-weight: 600; color: var(--x-tinta); opacity: .86; transition: opacity .2s; }
    .grande:hover { color: var(--x-reactor); } .chico:hover { opacity: 1; text-decoration: underline; text-underline-offset: 4px; }
    .panel li { animation: entra .4s calc(var(--i, 0) * 35ms + 60ms) both cubic-bezier(.2,.8,.2,1); }
    .punto { width: .5rem; height: .5rem; border-radius: 999px; }
    .t-iot { background: var(--x-iot); box-shadow: 0 0 8px var(--x-iot); } .t-ai { background: var(--x-ai); box-shadow: 0 0 8px var(--x-ai); }
    .t-ed { background: var(--x-ed-sol); box-shadow: 0 0 8px var(--x-ed-sol); } .t-df { background: var(--x-df); box-shadow: 0 0 8px var(--x-df); }
    .buscador { align-items: center; gap: 1rem; padding: 2rem 0 2.5rem; }
    .campo { flex: 1; background: transparent; border: 0; outline: none; color: var(--x-tinta); font-family: 'IBM Plex Sans', var(--font-sans); font-size: clamp(1.25rem, 2.4vw, 1.75rem); font-weight: 500; }
    .campo::placeholder { color: var(--x-grafito-suave); }
    .velo { position: fixed; inset: 0; z-index: 55; background: var(--x-noche); opacity: .55; animation: aparece .3s both; }

    .movil { position: absolute; left: 0; right: 0; top: 100%; height: calc(100dvh - 3.25rem); overflow-y: auto; background: var(--x-noche); padding: 1rem 1.25rem 3rem; animation: baja .3s both cubic-bezier(.2,.8,.2,1); }
    .item-movil { border-bottom: 1px solid var(--x-vidrio-borde); }
    .grande-movil { display: flex; width: 100%; align-items: center; justify-content: space-between; min-height: 3.75rem; font-family: 'IBM Plex Sans', var(--font-sans); font-size: 1.375rem; font-weight: 600; color: var(--x-tinta); }
    .sub-movil { display: flex; flex-direction: column; gap: .2rem; padding: 0 0 1rem 1.25rem; }
    .sub-movil a { display: flex; align-items: center; min-height: 2.75rem; color: var(--x-tinta-suave); font-weight: 500; }

    @keyframes baja { from { opacity: 0; transform: translateY(-8px); } }
    @keyframes entra { from { opacity: 0; transform: translateY(-6px); } }
    @keyframes aparece { from { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .panel, .panel li, .movil, .velo { animation: none; } }
  `,
  host: { '(document:keydown)': 'tecla($event)' },
})
export class SiteHeader {
  private readonly cart = inject(CartService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  protected readonly secciones = SECCIONES;
  protected readonly logo = 'https://res.cloudinary.com/dzlnnpdeu/image/upload/h_100,f_auto,q_auto/v1740524934/logoListo_k2hmwr.png';
  protected readonly count = this.cart.count;
  protected readonly total = this.cart.total;

  protected readonly abierto = signal<string | null>(null);
  protected readonly buscando = signal(false);
  protected readonly movil = signal(false);
  protected readonly abiertoMovil = signal<string | null>(null);
  protected readonly seccion = computed(() => SECCIONES.find((s) => s.id === this.abierto()) ?? null);
  private readonly q = viewChild<ElementRef<HTMLInputElement>>('q');
  private espera?: ReturnType<typeof setTimeout>;

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationStart)).subscribe(() => {
      this.cerrar();
      this.movil.set(false);
    });
  }

  protected abrir(id: string): void {
    clearTimeout(this.espera);
    this.buscando.set(false);
    this.abierto.set(id);
  }
  protected alternar(id: string): void {
    this.abierto() === id ? this.cerrar() : this.abrir(id);
  }
  protected mantener(): void {
    clearTimeout(this.espera);
  }
  /** Pequeña espera al salir: cruzar en diagonal hacia el panel no lo cierra (Fitts). */
  protected cerrarPronto(): void {
    clearTimeout(this.espera);
    if (this.buscando()) return;
    this.espera = setTimeout(() => this.abierto.set(null), 160);
  }
  protected cerrar(): void {
    clearTimeout(this.espera);
    this.abierto.set(null);
    this.buscando.set(false);
  }
  protected abrirBuscador(): void {
    this.abierto.set(null);
    this.buscando.set(true);
    setTimeout(() => this.q()?.nativeElement.focus());
  }
  protected buscar(e: Event, q: string): void {
    e.preventDefault();
    this.cerrar();
    this.router.navigate(['/tienda'], { queryParams: q.trim() ? { q: q.trim() } : {} });
  }
  /** Esc cierra; Ctrl/⌘ + K abre el buscador. */
  protected tecla(e: KeyboardEvent): void {
    if (e.key === 'Escape' && (this.abierto() || this.buscando() || this.movil())) {
      this.cerrar();
      this.movil.set(false);
      (this.host.nativeElement.querySelector('.entrada') as HTMLElement | null)?.blur();
    }
    if (e.key?.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      this.abrirBuscador();
    }
  }
}
