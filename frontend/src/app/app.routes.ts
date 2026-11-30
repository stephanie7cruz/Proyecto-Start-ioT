import { Routes } from '@angular/router';
import { adminGuard, clienteGuard } from './core/auth/auth';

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
    path: 'checkout', title: 'Pago seguro | Start IoT', canActivate: [clienteGuard],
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
        title: 'Start | Protege lo tuyo y automatiza tu empresa',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio),
        data: { brand: 'startiot' },
      },

      // Start AI: páginas originales, sin cambios de contenido.
      {
        path: 'servicios', title: 'Software y consultoría con IA | Start AI',
        loadComponent: () => import('./features/home/home').then((m) => m.HomeComponent),
        data: { brand: 'start-ai' },
      },
      {
        path: 'modulos', title: 'Módulos de software | Start AI',
        loadComponent: () => import('./features/products/products').then((m) => m.Products),
        data: { brand: 'start-ai' },
      },
      {
        path: 'billing', title: 'Cotiza tu software | Start AI',
        loadComponent: () => import('./features/billing/billing').then((m) => m.Billing),
        data: { brand: 'start-ai' },
      },

      // Tienda
      {
        path: 'tienda',
        title: 'Tienda de seguridad electrónica | Start IoT',
        data: { brand: 'tienda' },
        children: [
          { path: '', loadComponent: () => tienda().then((m) => m.Tienda) },
          { path: ':categoria', loadComponent: () => tienda().then((m) => m.Tienda) },
        ],
      },
      { path: 'producto/:slug', loadComponent: () => import('./features/tienda/producto').then((m) => m.ProductoPage), data: { brand: 'tienda' } },
      {
        path: 'personaliza', title: 'Personaliza tu kit de seguridad | Start IoT',
        loadComponent: () => import('./features/personaliza/personaliza').then((m) => m.Personaliza),
        data: { brand: 'startiot', pantallaCompleta: true },
      },
      {
        path: 'manuales', title: 'Manuales de uso | Start IoT',
        loadComponent: () => import('./features/manuales/manuales').then((m) => m.Manuales),
        data: { brand: 'startiot' },
      },
      {
        path: 'manuales/:slug', title: 'Manual de uso | Start IoT',
        loadComponent: () => import('./features/manuales/manuales').then((m) => m.Manual),
        data: { brand: 'startiot' },
      },
      {
        path: 'carrito', title: 'Tu carrito | Start IoT',
        loadComponent: () => import('./features/carrito/carrito').then((m) => m.Carrito),
        data: { brand: 'startiot' },
      },
      { path: 'pedido', title: 'Sigue tu pedido | Start IoT', canActivate: [clienteGuard], loadComponent: () => import('./features/tienda/pedido').then((m) => m.PedidoPage), data: { brand: 'tienda' } },
      { path: 'pedido/:codigo', title: 'Seguimiento de pedido | Start IoT', canActivate: [clienteGuard], loadComponent: () => import('./features/tienda/pedido').then((m) => m.PedidoPage), data: { brand: 'tienda' } },

      // Ecosistema digital
      { path: 'soluciones', title: 'Soluciones | Start IoT', loadComponent: () => eco().then((m) => m.Soluciones), data: { brand: 'startiot' } },
      {
        path: 'soluciones/edifica', title: 'Edifica · tu código de descuento | Start IoT',
        loadComponent: () => eco().then((m) => m.Edifica),
        data: { brand: 'agentwallet' },
      },
      { path: 'soluciones/agentwallet', redirectTo: '/soluciones/edifica' },
      // Rutas cortas para compartir.
      { path: 'edifica', redirectTo: '/soluciones/edifica' },
      { path: 'products', redirectTo: '/modulos' },
      { path: 'driveflow', redirectTo: '/soluciones/driveflow' },
      { path: 'soluciones/driveflow', title: 'DriveFlow, lista de espera | Start IoT', loadComponent: () => eco().then((m) => m.DriveFlow), data: { brand: 'driveflow' } },

      // Institucional
      { path: 'nosotros', title: 'Nosotros | Start IoT', loadComponent: () => eco().then((m) => m.Nosotros), data: { brand: 'startiot' } },
      { path: 'contacto', title: 'Contacto | Start IoT', loadComponent: () => eco().then((m) => m.Contacto), data: { brand: 'startiot' } },
      { path: 'cuenta', title: 'Mi cuenta | Start IoT', loadComponent: () => import('./features/cuenta/cuenta').then((m) => m.Cuenta), data: { brand: 'startiot', title: 'Mi cuenta' } },
      { path: 'legal/terminos', title: 'Términos y condiciones | Start IoT', loadComponent: legal, data: { brand: 'startiot', doc: 'terminos' } },
      { path: 'legal/privacidad', title: 'Privacidad y datos | Start IoT', loadComponent: legal, data: { brand: 'startiot', doc: 'privacidad' } },
      { path: 'legal/devoluciones', title: 'Devoluciones y garantía | Start IoT', loadComponent: legal, data: { brand: 'startiot', doc: 'devoluciones' } },

      // Vitrina del sistema de diseño
      { path: 'kit', loadComponent: () => import('./features/kit/kit').then((m) => m.Kit), data: { brand: 'startiot' } },

      {
        path: '**', title: 'Página no encontrada | Start IoT',
        loadComponent: pendiente,
        data: {
          noEncontrada: true,
          brand: 'startiot',
          title: 'Página no encontrada',
          icon: 'travel_explore',
          text: 'La dirección que buscas no existe o cambió de lugar. Vuelve al inicio o explora la tienda.',
        },
      },
    ],
  },
];
