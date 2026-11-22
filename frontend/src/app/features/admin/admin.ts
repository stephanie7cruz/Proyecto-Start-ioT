import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth';
import { mensajeError } from '../../core/services/tienda.service';
import { environment } from '../../../environments/environment';
import { ACTIVOS, CATEGORIAS } from '../personaliza/configurador.data';
import { CopPipe, UiBadge, UiButton, UiCard, UiField, UiIcon, UiInput, UiStat, Tone } from '../../shared/ui';

const API = `${environment.apiUrl}/api/admin`;

/** Carga una lista de /api/admin/{ruta} en una señal; `recargar()` la vuelve a pedir. */
function lista<T>(ruta: string) {
  const http = inject(HttpClient);
  const datos = signal<T[] | null>(null);
  const error = signal('');
  const recargar = () =>
    http.get<T[]>(`${API}/${ruta}`).subscribe({ next: (d) => datos.set(d), error: (e) => error.set(mensajeError(e)) });
  recargar();
  return { datos, error, recargar, http };
}

const TONO: Record<string, Tone> = {
  PENDIENTE: 'warning', PAGADO: 'brand', DESPACHADO: 'highlight', ENTREGADO: 'success', RECHAZADO: 'danger', CANCELADO: 'neutral',
  POR_DESPACHAR: 'warning', ERROR: 'danger', NOVEDAD: 'warning', APROBADO: 'success',
};

const TABLA = 'w-full min-w-[720px] text-left text-body-sm [&_th]:px-space-sm [&_th]:py-space-xs [&_th]:text-label-md [&_th]:text-fg-subtle [&_td]:px-space-sm [&_td]:py-space-xs [&_tr]:border-b [&_tr]:border-line';

@Component({
  selector: 'app-admin-ingresar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, UiButton, UiCard, UiField, UiIcon, UiInput],
  template: `
    <ui-card padding="lg" class="mx-auto mt-space-2xl max-w-md">
      <h1 class="text-headline-md text-fg">Ingresar al admin</h1>
      <form [formGroup]="form" (ngSubmit)="entrar()" class="mt-space-md flex flex-col gap-space-md">
        <ui-field for="correo" label="Correo"><input uiInput id="correo" type="email" formControlName="correo" autocomplete="username" /></ui-field>
        <ui-field for="clave" label="Contraseña"><input uiInput id="clave" type="password" formControlName="contrasena" autocomplete="current-password" /></ui-field>
        @if (error()) {
          <p role="alert" class="text-body-sm text-danger">{{ error() }}</p>
        }
        <button uiButton type="submit" [disabled]="form.invalid"><ui-icon name="login" [size]="18" />Ingresar</button>
      </form>
    </ui-card>
  `,
})
export class AdminIngresar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({ correo: ['', Validators.required], contrasena: ['', Validators.required] });

  protected entrar(): void {
    const { correo, contrasena } = this.form.getRawValue();
    this.auth.login(correo, contrasena).subscribe({
      next: (s) =>
        s.rol === 'ADMIN'
          ? this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('volver') ?? '/admin')
          : (this.auth.salir(), this.error.set('Esta cuenta no es de administrador.')),
      error: (e) => this.error.set(mensajeError(e)),
    });
  }
}

interface Resumen {
  pedidosPorEstado: Record<string, number>;
  ventas: number;
  costoVendido: number;
  gastos: number;
  utilidad: number;
  porDespachar: number;
  enviosConError: number;
  crmPendientes: number;
}

@Component({
  selector: 'app-admin-resumen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopPipe, UiBadge, UiCard, UiStat],
  template: `
    @if (r(); as r) {
      <div class="grid gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        <ui-stat tile label="Ventas pagadas" [value]="(r.ventas | cop)" icon="payments" />
        <ui-stat tile label="Utilidad estimada" [value]="(r.utilidad | cop)" icon="trending_up" [tone]="r.utilidad >= 0 ? 'success' : 'danger'" />
        <ui-stat tile label="Por despachar" [value]="'' + r.porDespachar" icon="local_shipping" [tone]="r.porDespachar ? 'warning' : 'default'" />
        <ui-stat tile label="Envíos con error" [value]="'' + r.enviosConError" icon="error" [tone]="r.enviosConError ? 'danger' : 'default'" />
      </div>
      <ui-card padding="md" class="mt-space-md">
        <h2 class="text-title-lg text-fg">Pedidos por estado</h2>
        <ul class="mt-space-sm flex flex-wrap gap-space-sm">
          @for (e of estados(); track e[0]) {
            <li><ui-badge [tone]="tono[e[0]] ?? 'neutral'">{{ e[0] }} · {{ e[1] }}</ui-badge></li>
          }
        </ul>
        <p class="mt-space-md text-body-sm text-fg-subtle">Eventos pendientes de enviar al CRM: {{ r.crmPendientes }}</p>
      </ui-card>
    } @else {
      <p class="text-body-md text-fg-muted">{{ error() || 'Cargando…' }}</p>
    }
  `,
})
export class AdminResumen {
  protected readonly tono = TONO;
  protected readonly r = signal<Resumen | null>(null);
  protected readonly error = signal('');
  protected readonly estados = computed(() => Object.entries(this.r()?.pedidosPorEstado ?? {}));
  constructor() {
    inject(HttpClient).get<Resumen>(`${API}/resumen`).subscribe({ next: (r) => this.r.set(r), error: (e) => this.error.set(mensajeError(e)) });
  }
}

interface PedidoFila { codigo: string; estado: string; cliente: string; email: string; telefono: string; ciudad: string; total: number; items: number; creadoEn: string }

@Component({
  selector: 'app-admin-ordenes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopPipe, DatePipe, UiBadge, UiCard],
  template: `
    <ui-card padding="none" class="overflow-x-auto">
      <table [class]="tabla">
        <thead><tr><th>Código</th><th>Fecha</th><th>Cliente</th><th>Ciudad</th><th>Items</th><th class="text-right">Total</th><th>Estado</th></tr></thead>
        <tbody>
          @for (p of l.datos(); track p.codigo) {
            <tr>
              <td class="font-mono"><a [href]="'/pedido/' + p.codigo" target="_blank" class="text-brand-text underline">{{ p.codigo }}</a></td>
              <td>{{ p.creadoEn | date: 'short' }}</td>
              <td>{{ p.cliente }}<br /><span class="text-fg-subtle">{{ p.email }} · {{ p.telefono }}</span></td>
              <td>{{ p.ciudad }}</td>
              <td class="tnum">{{ p.items }}</td>
              <td class="tnum text-right">{{ p.total | cop }}</td>
              <td><ui-badge [tone]="tono[p.estado] ?? 'neutral'">{{ p.estado }}</ui-badge></td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="text-fg-muted">{{ l.error() || 'Sin pedidos todavía.' }}</td></tr>
          }
        </tbody>
      </table>
    </ui-card>
  `,
})
export class AdminOrdenes {
  protected readonly tabla = TABLA;
  protected readonly tono = TONO;
  protected readonly l = lista<PedidoFila>('pedidos');
}

interface EnvioFila { codigo: string; estado: string; transportadora: string | null; guia: string | null; ordenExterna: string | null; ciudad: string; direccion: string; actualizadoEn: string }

@Component({
  selector: 'app-admin-despachos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, UiButton, UiCard, UiInput],
  template: `
    <p class="mb-space-md text-body-sm text-fg-muted">Sin token de Dropi los envíos quedan POR_DESPACHAR: crea la orden en Dropi y registra aquí la guía.</p>
    <ui-card padding="none" class="overflow-x-auto">
      <table [class]="tabla">
        <thead><tr><th>Pedido</th><th>Destino</th><th>Estado</th><th>Transportadora</th><th>Guía</th><th></th></tr></thead>
        <tbody>
          @for (e of l.datos(); track e.codigo) {
            <tr>
              <td class="font-mono">{{ e.codigo }}<br /><span class="text-fg-subtle">{{ e.actualizadoEn | date: 'short' }}</span></td>
              <td>{{ e.ciudad }}<br /><span class="text-fg-subtle">{{ e.direccion }}</span></td>
              <td>
                <select uiInput class="h-9!" [value]="e.estado" #est [attr.aria-label]="'Estado de ' + e.codigo">
                  @for (s of estados; track s) { <option [value]="s">{{ s }}</option> }
                </select>
              </td>
              <td><input uiInput class="h-9!" #tr [value]="e.transportadora ?? ''" [attr.aria-label]="'Transportadora de ' + e.codigo" /></td>
              <td><input uiInput class="h-9!" #gu [value]="e.guia ?? ''" [attr.aria-label]="'Guía de ' + e.codigo" /></td>
              <td><button uiButton size="sm" type="button" (click)="guardar(e.codigo, est.value, tr.value, gu.value)">Guardar</button></td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="text-fg-muted">{{ l.error() || 'No hay envíos.' }}</td></tr>
          }
        </tbody>
      </table>
    </ui-card>
    @if (msg()) { <p role="status" class="mt-space-sm text-body-sm text-fg-muted">{{ msg() }}</p> }
  `,
})
export class AdminDespachos {
  protected readonly tabla = TABLA;
  protected readonly estados = ['POR_DESPACHAR', 'DESPACHADO', 'ENTREGADO', 'NOVEDAD', 'ERROR'];
  protected readonly l = lista<EnvioFila>('envios');
  protected readonly msg = signal('');
  protected guardar(codigo: string, estado: string, transportadora: string, guia: string): void {
    this.l.http.put(`${API}/pedidos/${codigo}/envio`, { estado, transportadora: transportadora || null, guia: guia || null }).subscribe({
      next: () => { this.msg.set(`Envío ${codigo} actualizado.`); this.l.recargar(); },
      error: (e) => this.msg.set(mensajeError(e)),
    });
  }
}

interface PagoFila { codigo: string; referencia: string; monto: number; estado: string; metodo: string | null; transaccionId: string | null; creadoEn: string }

@Component({
  selector: 'app-admin-pagos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopPipe, DatePipe, UiBadge, UiCard],
  template: `
    <ui-card padding="none" class="overflow-x-auto">
      <table [class]="tabla">
        <thead><tr><th>Fecha</th><th>Pedido</th><th>Referencia Wompi</th><th>Método</th><th class="text-right">Monto</th><th>Estado</th></tr></thead>
        <tbody>
          @for (p of l.datos(); track p.referencia) {
            <tr>
              <td>{{ p.creadoEn | date: 'short' }}</td><td class="font-mono">{{ p.codigo }}</td>
              <td class="font-mono">{{ p.referencia }}<br /><span class="text-fg-subtle">{{ p.transaccionId }}</span></td>
              <td>{{ p.metodo ?? '—' }}</td><td class="tnum text-right">{{ p.monto | cop }}</td>
              <td><ui-badge [tone]="tono[p.estado] ?? 'neutral'">{{ p.estado }}</ui-badge></td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="text-fg-muted">{{ l.error() || 'Sin pagos.' }}</td></tr>
          }
        </tbody>
      </table>
    </ui-card>
    <p class="mt-space-sm text-body-sm text-fg-subtle">La factura electrónica DIAN se emite con el proveedor autorizado (pendiente de integrar).</p>
  `,
})
export class AdminPagos {
  protected readonly tabla = TABLA;
  protected readonly tono = TONO;
  protected readonly l = lista<PagoFila>('pagos');
}

interface Gasto { id: number; fecha: string; categoria: string; descripcion: string | null; monto: number }

@Component({
  selector: 'app-admin-gastos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, CopPipe, UiButton, UiCard, UiField, UiIcon, UiInput],
  template: `
    <ui-card padding="md">
      <form [formGroup]="form" (ngSubmit)="crear()" class="grid items-end gap-space-sm md:grid-cols-5">
        <ui-field for="g-fecha" label="Fecha"><input uiInput id="g-fecha" type="date" formControlName="fecha" /></ui-field>
        <ui-field for="g-cat" label="Categoría">
          <select uiInput id="g-cat" formControlName="categoria">
            @for (c of categorias; track c) { <option [value]="c">{{ c }}</option> }
          </select>
        </ui-field>
        <ui-field for="g-desc" label="Descripción"><input uiInput id="g-desc" formControlName="descripcion" /></ui-field>
        <ui-field for="g-monto" label="Monto (COP)"><input uiInput id="g-monto" type="number" min="0" formControlName="monto" /></ui-field>
        <button uiButton type="submit" [disabled]="form.invalid"><ui-icon name="add" [size]="18" />Registrar</button>
      </form>
    </ui-card>
    <ui-card padding="none" class="mt-space-md overflow-x-auto">
      <table [class]="tabla">
        <thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th class="text-right">Monto</th><th></th></tr></thead>
        <tbody>
          @for (g of l.datos(); track g.id) {
            <tr>
              <td>{{ g.fecha }}</td><td>{{ g.categoria }}</td><td>{{ g.descripcion }}</td><td class="tnum text-right">{{ g.monto | cop }}</td>
              <td><button uiButton variant="ghost" size="sm" type="button" (click)="borrar(g.id)" [attr.aria-label]="'Borrar gasto ' + g.id"><ui-icon name="delete" [size]="16" /></button></td>
            </tr>
          } @empty {
            <tr><td colspan="5" class="text-fg-muted">{{ l.error() || 'Sin gastos registrados.' }}</td></tr>
          }
        </tbody>
      </table>
    </ui-card>
  `,
})
export class AdminGastos {
  protected readonly tabla = TABLA;
  protected readonly categorias = ['Publicidad', 'Envíos', 'Comisiones pasarela', 'Instalación', 'Software', 'Nómina', 'Impuestos', 'Otros'];
  protected readonly l = lista<Gasto>('gastos');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    fecha: [new Date().toISOString().slice(0, 10), Validators.required],
    categoria: ['Publicidad', Validators.required],
    descripcion: [''],
    monto: [0, [Validators.required, Validators.min(0)]],
  });
  protected crear(): void {
    this.l.http.post(`${API}/gastos`, this.form.getRawValue()).subscribe(() => { this.form.patchValue({ descripcion: '', monto: 0 }); this.l.recargar(); });
  }
  protected borrar(id: number): void {
    this.l.http.delete(`${API}/gastos/${id}`).subscribe(() => this.l.recargar());
  }
}

interface ProductoAdmin { id: number; slug: string; nombre: string; categoria: string; precio: number; costo: number | null; dropiId: string | null; publicado: boolean; imagen: string; origen: string; requiere: string }

@Component({
  selector: 'app-admin-catalogo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, UiButton, UiCard, UiField, UiIcon, UiInput],
  template: `
    <ui-card padding="md" class="mb-space-md">
      <h2 class="text-title-lg text-fg">Nuevo producto</h2>
      <p class="mb-space-sm text-body-sm text-fg-muted">
        Productos de Dropi. Al publicarlo aparece en la tienda, en «Crea tu escudo» (según la categoría y dónde se usa) y con su manual.
        Si reemplaza un producto de prueba, mejor usa «Reemplazar con Dropi» en la tabla.
      </p>
      <form [formGroup]="nuevo" (ngSubmit)="crear()" class="grid items-end gap-space-sm md:grid-cols-4">
        <ui-field for="n-nombre" label="Nombre"><input uiInput id="n-nombre" formControlName="nombre" (blur)="sugerirSlug()" /></ui-field>
        <ui-field for="n-slug" label="Slug (URL)"><input uiInput id="n-slug" formControlName="slug" placeholder="electroiman-280kg" /></ui-field>
        <ui-field for="n-cat" label="Categoría">
          <select uiInput id="n-cat" formControlName="categoria">
            @for (c of categorias; track c.value) { <option [value]="c.value">{{ c.label }}</option> }
          </select>
        </ui-field>
        <ui-field for="n-precio" label="Precio de venta (COP)"><input uiInput id="n-precio" type="number" min="1" formControlName="precio" /></ui-field>
        <ui-field for="n-desc" label="Descripción" class="md:col-span-2"><input uiInput id="n-desc" formControlName="descripcion" /></ui-field>
        <ui-field for="n-img" label="URL de la imagen (https)" class="md:col-span-2"><input uiInput id="n-img" formControlName="imagen" /></ui-field>
        <ui-field for="n-specs" label="Características (separadas por coma)" class="md:col-span-2"><input uiInput id="n-specs" formControlName="specs" /></ui-field>
        <ui-field for="n-costo" label="Costo proveedor"><input uiInput id="n-costo" type="number" min="0" formControlName="costo" /></ui-field>
        <ui-field for="n-dropi" label="Id Dropi"><input uiInput id="n-dropi" formControlName="dropiId" /></ui-field>
        <fieldset class="md:col-span-4">
          <legend class="mb-1 text-label-md text-fg-subtle">Necesita para funcionar (se agrega solo al escudo del cliente)</legend>
          <div class="flex max-h-32 flex-wrap gap-x-space-md gap-y-1 overflow-y-auto rounded-md border border-line p-space-xs">
            @for (r of l.datos() ?? []; track r.id) {
              <label class="inline-flex items-center gap-1 text-body-sm text-fg">
                <input type="checkbox" class="size-4" [checked]="requiere().includes(r.slug)" (change)="toggleRequiere(r.slug)" />{{ r.nombre }}
              </label>
            }
          </div>
        </fieldset>
        <fieldset class="flex flex-wrap gap-x-space-md gap-y-1 md:col-span-3">
          <legend class="mb-1 text-label-md text-fg-subtle">Dónde se usa</legend>
          @for (a of activos; track a.id) {
            <label class="inline-flex items-center gap-1 text-body-sm text-fg">
              <input type="checkbox" class="size-4" [checked]="usos().includes(a.id)" (change)="toggleUso(a.id)" />{{ a.nombre }}
            </label>
          }
        </fieldset>
        <button uiButton type="submit" [disabled]="nuevo.invalid"><ui-icon name="add" [size]="18" />Crear producto</button>
      </form>
    </ui-card>
    <div class="mb-space-sm flex flex-wrap items-center justify-between gap-space-sm">
      <p class="text-body-sm text-fg-muted">El costo de proveedor alimenta la rentabilidad. El id Dropi se usa al crear la orden.</p>
      <div class="flex gap-1" role="group" aria-label="Filtrar productos">
        @for (f of filtros; track f.id) {
          <button uiButton size="sm" type="button" [variant]="filtro() === f.id ? 'primary' : 'outline'" (click)="filtro.set(f.id)">{{ f.label }} ({{ cuenta(f.id) }})</button>
        }
      </div>
    </div>
    <ui-card padding="none" class="overflow-x-auto">
      <table [class]="tabla">
        <thead><tr><th>Producto</th><th>Foto (URL https)</th><th>Precio</th><th>Costo</th><th>Id Dropi</th><th>Publicado</th><th></th></tr></thead>
        <tbody>
          @for (p of visibles(); track p.id) {
            <tr>
              <td>
                <span class="font-semibold text-fg">{{ p.nombre }}</span>
                @if (p.origen === 'mock') { <span class="ml-1 rounded-full bg-warning/20 px-2 py-0.5 text-label-sm font-semibold text-fg">Mock</span> }
                <br /><span class="font-mono text-fg-subtle">{{ p.slug }}</span>
                @if (p.origen === 'mock') {
                  <br /><button uiButton size="sm" variant="link" type="button" (click)="reemplazando.set(reemplazando() === p.id ? null : p.id)">Reemplazar con Dropi</button>
                }
              </td>
              <td><input uiInput class="h-9! w-56" #im [value]="p.imagen ?? ''" placeholder="Sin foto" [attr.aria-label]="'URL de la foto de ' + p.nombre" /></td>
              <td><input uiInput class="h-9! w-32" type="number" min="0" #pr [value]="p.precio" [attr.aria-label]="'Precio de ' + p.nombre" /></td>
              <td><input uiInput class="h-9! w-32" type="number" min="0" #co [value]="p.costo ?? ''" [attr.aria-label]="'Costo de ' + p.nombre" /></td>
              <td><input uiInput class="h-9! w-32" #dr [value]="p.dropiId ?? ''" [attr.aria-label]="'Id Dropi de ' + p.nombre" /></td>
              <td><input type="checkbox" class="size-5" #pu [checked]="p.publicado" [attr.aria-label]="'Publicar ' + p.nombre" /></td>
              <td><button uiButton size="sm" type="button" (click)="guardar(p.id, pr.value, co.value, dr.value, pu.checked, im.value)">Guardar</button></td>
            </tr>
            @if (reemplazando() === p.id) {
              <tr class="bg-surface-2">
                <td colspan="7">
                  <p class="mb-space-xs text-body-sm text-fg">
                    Pega los datos del producto en Dropi. Conserva su lugar en «Crea tu escudo», lo que necesita para funcionar y su manual.
                  </p>
                  <div class="flex flex-wrap items-end gap-space-sm">
                    <ui-field for="r-id" label="Id o enlace de Dropi"><input uiInput id="r-id" class="w-48" #rid /></ui-field>
                    <ui-field for="r-nom" label="Nombre"><input uiInput id="r-nom" class="w-64" #rnom [value]="p.nombre" /></ui-field>
                    <ui-field for="r-pre" label="Precio de venta"><input uiInput id="r-pre" class="w-32" type="number" min="1" #rpre [value]="p.precio" /></ui-field>
                    <ui-field for="r-cos" label="Costo"><input uiInput id="r-cos" class="w-32" type="number" min="0" #rcos /></ui-field>
                    <ui-field for="r-img" label="URL de la foto (https)"><input uiInput id="r-img" class="w-64" #rimg /></ui-field>
                    <button uiButton type="button" (click)="reemplazar(p.id, rid.value, rnom.value, rpre.value, rcos.value, rimg.value)">Reemplazar</button>
                  </div>
                </td>
              </tr>
            }
          }
        </tbody>
      </table>
    </ui-card>
    @if (msg()) { <p role="status" class="mt-space-sm text-body-sm text-fg-muted">{{ msg() }}</p> }
  `,
})
export class AdminCatalogo {
  protected readonly tabla = TABLA;
  protected readonly l = lista<ProductoAdmin>('productos');
  protected readonly msg = signal('');
  protected readonly categorias = CATEGORIAS;
  protected readonly activos = ACTIVOS;
  protected readonly usos = signal<string[]>(['casa', 'negocio']);
  protected readonly requiere = signal<string[]>([]);
  protected readonly filtros = [{ id: 'todos', label: 'Todos' }, { id: 'mock', label: 'Mock' }, { id: 'dropi', label: 'Dropi' }];
  protected readonly filtro = signal('todos');
  protected readonly reemplazando = signal<number | null>(null);
  protected readonly visibles = computed(() => (this.l.datos() ?? []).filter((p) => this.filtro() === 'todos' || (p.origen ?? 'dropi') === this.filtro()));
  protected cuenta(f: string): number {
    return (this.l.datos() ?? []).filter((p) => f === 'todos' || (p.origen ?? 'dropi') === f).length;
  }

  protected toggleRequiere(slug: string): void {
    this.requiere.update((r) => (r.includes(slug) ? r.filter((x) => x !== slug) : [...r, slug]));
  }

  /** Un mock pasa a ser el producto real de Dropi (el backend lo marca origen dropi al recibir el id). */
  protected reemplazar(id: number, dropi: string, nombre: string, precio: string, costo: string, imagen: string): void {
    // Acepta el id o el enlace del producto: se toma el último número largo de la URL.
    const dropiId = (dropi.match(/\d{3,}/g)?.pop() ?? dropi).trim();
    if (!dropiId) return this.msg.set('Escribe el id o pega el enlace del producto en Dropi.');
    const body = { dropiId, nombre: nombre.trim(), precio: precio === '' ? null : +precio, costo: costo === '' ? null : +costo, imagen: imagen.trim() || null };
    this.l.http.patch(`${API}/productos/${id}`, body).subscribe({
      next: () => { this.msg.set(`Listo: ${nombre} ahora es el producto de Dropi ${dropiId}.`); this.reemplazando.set(null); this.l.recargar(); },
      error: (e) => this.msg.set(mensajeError(e)),
    });
  }
  protected readonly nuevo = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(160)]],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9][a-z0-9-]{1,79}$/)]],
    categoria: ['ACCESO', Validators.required],
    precio: [0, [Validators.required, Validators.min(1)]],
    descripcion: [''],
    imagen: ['', Validators.pattern(/^(https:\/\/\S+)?$/)],
    specs: [''],
    costo: [null as number | null],
    dropiId: [''],
  });

  protected toggleUso(id: string): void {
    this.usos.update((u) => (u.includes(id) ? u.filter((x) => x !== id) : [...u, id]));
  }

  protected sugerirSlug(): void {
    if (this.nuevo.controls.slug.value) return;
    const s = this.nuevo.controls.nombre.value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    this.nuevo.controls.slug.setValue(s.slice(0, 80));
  }

  protected crear(): void {
    const v = this.nuevo.getRawValue();
    const body = { ...v, activos: this.usos().join(','), requiere: this.requiere().join(','), costo: v.costo ?? null, dropiId: v.dropiId || null, imagen: v.imagen || null };
    this.l.http.post(`${API}/productos`, body).subscribe({
      next: () => { this.msg.set(`Producto ${v.nombre} creado y publicado.`); this.nuevo.reset(); this.l.recargar(); },
      error: (e) => this.msg.set(mensajeError(e)),
    });
  }

  protected guardar(id: number, precio: string, costo: string, dropiId: string, publicado: boolean, imagen: string): void {
    const body = { precio: precio === '' ? null : +precio, costo: costo === '' ? null : +costo, dropiId: dropiId || null, publicado, imagen: imagen.trim() };
    this.l.http.patch(`${API}/productos/${id}`, body).subscribe({ next: () => this.msg.set('Producto guardado.'), error: (e) => this.msg.set(mensajeError(e)) });
  }
}

@Component({
  selector: 'app-admin-rentabilidad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CopPipe, UiCard, UiStat],
  template: `
    @if (r(); as r) {
      <div class="grid gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        <ui-stat tile label="Ventas" [value]="(r.ventas | cop)" icon="payments" />
        <ui-stat tile label="Costo de lo vendido" [value]="(r.costoVendido | cop)" icon="inventory" />
        <ui-stat tile label="Gastos operativos" [value]="(r.gastos | cop)" icon="receipt_long" />
        <ui-stat tile label="Utilidad" [value]="(r.utilidad | cop)" icon="trending_up" [tone]="r.utilidad >= 0 ? 'success' : 'danger'" [hint]="margen(r)" />
      </div>
      <ui-card padding="md" class="mt-space-md text-body-sm text-fg-muted">
        Utilidad = ventas pagadas − costo de proveedor registrado en Catálogo − gastos. IVA, retenciones y comisiones de Wompi
        se registran como gastos hasta integrar facturación DIAN; valida con el contador antes de tomar decisiones tributarias.
      </ui-card>
    }
  `,
})
export class AdminRentabilidad {
  protected readonly r = signal<Resumen | null>(null);
  constructor() {
    inject(HttpClient).get<Resumen>(`${API}/resumen`).subscribe((r) => this.r.set(r));
  }
  protected margen(r: Resumen): string {
    return r.ventas ? `Margen ${((100 * r.utilidad) / r.ventas).toFixed(1)} %` : '';
  }
}

interface Medio { id: number; productoId: number; tipo: string; url: string; bytes: number | null; estado: string; origen: string | null; licencia: string | null }

@Component({
  selector: 'app-admin-medios',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiButton, UiCard],
  template: `
    <p class="mb-space-md text-body-sm text-fg-muted">Medios generados por media-forge (profundidad DA3, modelos 3D). Revisa fidelidad y derechos de imagen antes de aprobar.</p>
    <ul class="grid gap-space-md sm:grid-cols-2 lg:grid-cols-3">
      @for (m of l.datos(); track m.id) {
        <li>
          <ui-card padding="md" class="flex flex-col gap-space-sm">
            @if (m.tipo === 'depth' || m.tipo === 'foto' || m.tipo === 'poster') {
              <img [src]="m.url" [alt]="m.tipo + ' del producto ' + m.productoId" class="aspect-square w-full rounded-md bg-surface-2 object-contain" loading="lazy" />
            } @else {
              <a [href]="m.url" target="_blank" rel="noopener" class="text-brand-text underline">Abrir {{ m.tipo }}</a>
            }
            <p class="text-body-sm text-fg-muted">Producto {{ m.productoId }} · {{ m.tipo }} · {{ m.origen }} · {{ m.licencia ?? 'sin licencia' }}</p>
            <div class="flex gap-space-xs">
              <button uiButton size="sm" type="button" (click)="revisar(m.id, 'APROBADO')">Aprobar</button>
              <button uiButton size="sm" variant="outline" type="button" (click)="revisar(m.id, 'RECHAZADO')">Rechazar</button>
            </div>
          </ui-card>
        </li>
      } @empty {
        <li class="text-body-md text-fg-muted">{{ l.error() || 'No hay medios pendientes de revisión.' }}</li>
      }
    </ul>
  `,
})
export class AdminMedios {
  protected readonly l = lista<Medio>('medios');
  protected revisar(id: number, estado: string): void {
    this.l.http.put(`${API}/medios/${id}`, { estado }).subscribe(() => this.l.recargar());
  }
}
