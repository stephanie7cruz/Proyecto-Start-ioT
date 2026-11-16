import { Routes } from '@angular/router';
import { adminGuard } from './core/auth/auth';

const pendiente = () => import('./features/pendiente/pendiente').then((m) => m.Pendiente);
const admin = () => import('./features/admin/admin');
const tienda = () => import('./features/tienda/tienda');
const eco = () => import('./features/ecosistema/ecosistema');
const legal = () => import('./features/legal/legal').then((m) => m.Legal);

/**
 * Tres layouts: público (portal + sub-sitios), checkout y admin.
 * Cada ruta declara su marca en `data.brand`; BrandService la aplica en <html data-brand>.
 * `title`/`icon` alimentan la página provisional y las migas del admin.
 */
export const routes: Routes = [
  {
    path: 'checkout',
    loadComponent: () => import('./core/layout/checkout-layout').then((m) => m.CheckoutLayout),
    data: { brand: 'tienda' },
    children: [{ path: '', loadComponent: () => import('./features/tienda/checkout').then((m) => m.Checkout) }],
  },
  {
    path: 'admin',
    loadComponent: () => import('./core/layout/admin-layout').then((m) => m.AdminLayout),
    data: { brand: 'startiot' },
    children: [
      { path: 'ingresar', loadComponent: () => admin().then((m) => m.AdminIngresar), data: { title: 'Ingresar' } },
      {
        path: '',
        canActivateChild: [adminGuard],
        children: [
          { path: '', loadComponent: () => admin().then((m) => m.AdminResumen), data: { title: 'Resumen general', icon: 'grid_view' } },
          { path: 'ordenes', loadComponent: () => admin().then((m) => m.AdminOrdenes), data: { title: 'Órdenes', icon: 'inventory_2' } },
          { path: 'catalogo', loadComponent: () => admin().then((m) => m.AdminCatalogo), data: { title: 'Catálogo y dispositivos', icon: 'memory' } },
          { path: 'despachos', loadComponent: () => admin().then((m) => m.AdminDespachos), data: { title: 'Despachos y logística', icon: 'local_shipping' } },
          { path: 'pagos', loadComponent: () => admin().then((m) => m.AdminPagos), data: { title: 'Pagos y facturación', icon: 'account_balance' } },
          { path: 'gastos', loadComponent: () => admin().then((m) => m.AdminGastos), data: { title: 'Gastos operativos', icon: 'receipt_long' } },
          { path: 'rentabilidad', loadComponent: () => admin().then((m) => m.AdminRentabilidad), data: { title: 'Márgenes y rentabilidad', icon: 'trending_up' } },
          { path: 'medios', loadComponent: () => admin().then((m) => m.AdminMedios), data: { title: 'Medios 3D y profundidad', icon: 'view_in_ar' } },
        ],
      },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./core/layout/public-layout').then((m) => m.PublicLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio),
        data: { brand: 'startiot' },
      },

      // Start AI: páginas originales, sin cambios de contenido.
      {
        path: 'servicios',
        loadComponent: () => import('./features/home/home').then((m) => m.HomeComponent),
        data: { brand: 'start-ai', legacy: true },
      },
      {
        path: 'products',
        loadComponent: () => import('./features/products/products').then((m) => m.Products),
        data: { brand: 'start-ai', legacy: true },
      },
      {
        path: 'billing',
        loadComponent: () => import('./features/billing/billing').then((m) => m.Billing),
        data: { brand: 'start-ai', legacy: true },
      },

      // Tienda
      {
        path: 'tienda',
        data: { brand: 'tienda' },
        children: [
          { path: '', loadComponent: () => tienda().then((m) => m.Tienda) },
          { path: ':categoria', loadComponent: () => tienda().then((m) => m.Tienda) },
        ],
      },
      { path: 'producto/:slug', loadComponent: () => import('./features/tienda/producto').then((m) => m.ProductoPage), data: { brand: 'tienda' } },
      {
        path: 'personaliza',
        loadComponent: () => import('./features/personaliza/personaliza').then((m) => m.Personaliza),
        data: { brand: 'startiot' },
      },
      {
        path: 'carrito',
        loadComponent: () => import('./features/carrito/carrito').then((m) => m.Carrito),
        data: { brand: 'startiot' },
      },
      { path: 'pedido', loadComponent: () => import('./features/tienda/pedido').then((m) => m.PedidoPage), data: { brand: 'tienda' } },
      { path: 'pedido/:codigo', loadComponent: () => import('./features/tienda/pedido').then((m) => m.PedidoPage), data: { brand: 'tienda' } },

      // Ecosistema digital
      { path: 'soluciones', loadComponent: () => eco().then((m) => m.Soluciones), data: { brand: 'startiot' } },
      {
        path: 'soluciones/agentwallet',
        loadComponent: () => eco().then((m) => m.AgentWallet),
        data: { brand: 'agentwallet' },
      },
      { path: 'soluciones/driveflow', loadComponent: () => eco().then((m) => m.DriveFlow), data: { brand: 'driveflow' } },

      // Institucional
      { path: 'nosotros', loadComponent: () => eco().then((m) => m.Nosotros), data: { brand: 'startiot' } },
      { path: 'contacto', loadComponent: () => eco().then((m) => m.Contacto), data: { brand: 'startiot' } },
      { path: 'cuenta', loadComponent: () => import('./features/cuenta/cuenta').then((m) => m.Cuenta), data: { brand: 'startiot', title: 'Mi cuenta' } },
      { path: 'legal/terminos', loadComponent: legal, data: { brand: 'startiot', doc: 'terminos' } },
      { path: 'legal/privacidad', loadComponent: legal, data: { brand: 'startiot', doc: 'privacidad' } },
      { path: 'legal/devoluciones', loadComponent: legal, data: { brand: 'startiot', doc: 'devoluciones' } },

      // Vitrina del sistema de diseño
      { path: 'kit', loadComponent: () => import('./features/kit/kit').then((m) => m.Kit), data: { brand: 'startiot' } },

      {
        path: '**',
        loadComponent: pendiente,
        data: {
          brand: 'startiot',
          title: 'Página no encontrada',
          icon: 'travel_explore',
          text: 'La dirección que buscas no existe o cambió de lugar. Vuelve al inicio o explora la tienda.',
        },
      },
    ],
  },
];
