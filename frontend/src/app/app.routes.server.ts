import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * El catálogo, los precios y los módulos salen de la base de datos: las páginas se renderizan en el servidor en cada
 * visita (RenderMode.Server), así un cambio en el CRM o en la base de datos se ve sin volver a desplegar.
 * Solo los textos legales, que no dependen de datos, se prerenderizan.
 */
export const serverRoutes: ServerRoute[] = [
  // Dependen del navegador (sesión, carrito, estado del pago): se renderizan en el cliente.
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: 'checkout', renderMode: RenderMode.Client },
  { path: 'carrito', renderMode: RenderMode.Client },
  { path: 'cuenta', renderMode: RenderMode.Client },
  { path: 'pedido', renderMode: RenderMode.Client },
  { path: 'pedido/:codigo', renderMode: RenderMode.Client },
  { path: 'billing', renderMode: RenderMode.Client },
  { path: 'kit', renderMode: RenderMode.Client },
  { path: 'legal/terminos', renderMode: RenderMode.Prerender },
  { path: 'legal/privacidad', renderMode: RenderMode.Prerender },
  { path: 'legal/devoluciones', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Server },
];
