import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Rutas con parámetro: se renderizan en el navegador hasta tener el catálogo para listar los parámetros.
  { path: 'tienda/:categoria', renderMode: RenderMode.Client },
  { path: 'producto/:slug', renderMode: RenderMode.Client },
  { path: 'pedido/:codigo', renderMode: RenderMode.Client },
  // Dependen del navegador (sesión, carrito, estado del pago): sin prerender.
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: 'checkout', renderMode: RenderMode.Client },
  { path: 'pedido', renderMode: RenderMode.Client },
  // Vitrina interna: no se prerenderiza.
  { path: 'kit', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender },
];
