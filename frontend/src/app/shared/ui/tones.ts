import type { Tone } from '../../core/brand/brands';

export type { Tone };

/** Color de texto por tono (también colorea los puntos de estado vía `bg-current`). */
export const TONE_TEXT: Record<Tone, string> = {
  brand: 'text-brand-text',
  highlight: 'text-highlight',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  info: 'text-info',
  neutral: 'text-fg-muted',
};

/** Fondo suave + texto: badges, chips de estado. */
export const TONE_SOFT: Record<Tone, string> = {
  brand: 'bg-brand-soft text-brand-text',
  highlight: 'bg-highlight-soft text-highlight',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
  info: 'bg-info/15 text-info',
  neutral: 'bg-raised text-fg-muted',
};

/** Relleno sólido: etiquetas sobre imágenes (TOP VENTAS, NUEVO). */
export const TONE_SOLID: Record<Tone, string> = {
  brand: 'bg-brand text-on-brand',
  highlight: 'bg-highlight text-fg-inverse',
  success: 'bg-success text-fg-inverse',
  warning: 'bg-warning text-fg-inverse',
  danger: 'bg-danger text-white',
  info: 'bg-info text-fg-inverse',
  neutral: 'bg-raised-2 text-fg',
};
