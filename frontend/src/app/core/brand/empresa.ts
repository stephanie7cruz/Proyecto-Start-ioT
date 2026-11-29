/**
 * Datos legales y de contacto de la empresa (RUT de la DIAN, actualizado el 24 nov 2026). Fuente única: legales,
 * footer, contacto, checkout y mensajes de error los toman de aquí.
 */
export const EMPRESA = {
  razonSocial: 'START IOT SYSTEM SAS',
  nit: '901.876.210-8',
  domicilio: 'Calle 72 # 8-13, Bogotá D.C., Colombia',
  correo: 'startiotpro@gmail.com',
  telefono: '319 265 0209',
  /** Número internacional para enlaces de WhatsApp (wa.me). */
  whatsapp: '573192650209',
} as const;

/** Enlace de WhatsApp con un mensaje inicial. */
export const whatsapp = (mensaje = 'Hola, tengo una pregunta sobre Start.') =>
  `https://wa.me/${EMPRESA.whatsapp}?text=${encodeURIComponent(mensaje)}`;
