import { Routes } from '@angular/router';

const pendiente = () => import('./features/pendiente/pendiente').then((m) => m.Pendiente);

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
    children: [{ path: '', loadComponent: pendiente, data: { title: 'Checkout seguro', icon: 'lock' } }],
  },
  {
    path: 'admin',
    loadComponent: () => import('./core/layout/admin-layout').then((m) => m.AdminLayout),
    data: { brand: 'startiot' },
    children: [
      { path: '', loadComponent: pendiente, data: { title: 'Resumen general', icon: 'grid_view' } },
      { path: 'ordenes', loadComponent: pendiente, data: { title: 'Órdenes', icon: 'inventory_2' } },
      { path: 'catalogo', loadComponent: pendiente, data: { title: 'Catálogo y dispositivos', icon: 'memory' } },
      { path: 'despachos', loadComponent: pendiente, data: { title: 'Despachos y logística', icon: 'local_shipping' } },
      { path: 'pagos', loadComponent: pendiente, data: { title: 'Pagos y facturación', icon: 'account_balance' } },
      { path: 'gastos', loadComponent: pendiente, data: { title: 'Gastos operativos', icon: 'receipt_long' } },
      { path: 'rentabilidad', loadComponent: pendiente, data: { title: 'Márgenes y rentabilidad', icon: 'trending_up' } },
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
          { path: '', loadComponent: pendiente, data: { title: 'Tienda y hardware homologado', icon: 'storefront' } },
          { path: ':categoria', loadComponent: pendiente, data: { title: 'Categoría', icon: 'category' } },
        ],
      },
      { path: 'producto/:slug', loadComponent: pendiente, data: { brand: 'tienda', title: 'Detalle de producto', icon: 'memory' } },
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
      { path: 'pedido', loadComponent: pendiente, data: { brand: 'tienda', title: 'Seguimiento de pedido', icon: 'local_shipping' } },
      { path: 'pedido/:codigo', loadComponent: pendiente, data: { brand: 'tienda', title: 'Seguimiento de pedido', icon: 'local_shipping' } },

      // Ecosistema digital
      { path: 'soluciones', loadComponent: pendiente, data: { brand: 'startiot', title: 'Soluciones del ecosistema', icon: 'apps' } },
      {
        path: 'soluciones/agentwallet',
        loadComponent: pendiente,
        data: { brand: 'agentwallet', title: 'AgentWallet', icon: 'account_balance_wallet' },
      },
      { path: 'soluciones/driveflow', loadComponent: pendiente, data: { brand: 'driveflow', title: 'DriveFlow', icon: 'route' } },

      // Institucional
      { path: 'nosotros', loadComponent: pendiente, data: { brand: 'startiot', title: 'Nosotros', icon: 'groups' } },
      { path: 'contacto', loadComponent: pendiente, data: { brand: 'startiot', title: 'Contacto', icon: 'support_agent' } },
      { path: 'cuenta', loadComponent: pendiente, data: { brand: 'startiot', title: 'Mi cuenta', icon: 'person' } },
      { path: 'legal/terminos', loadComponent: pendiente, data: { brand: 'startiot', title: 'Términos y condiciones', icon: 'gavel' } },
      { path: 'legal/privacidad', loadComponent: pendiente, data: { brand: 'startiot', title: 'Privacidad y datos', icon: 'shield' } },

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
