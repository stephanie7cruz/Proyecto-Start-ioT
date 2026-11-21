import { DestroyRef, ElementRef, afterNextRender, inject } from '@angular/core';

/**
 * GSAP para los momentos de movimiento de cada línea (docs/IDENTIDAD_LINEAS.md › Movimiento).
 *
 * - Se carga con import dinámico y solo en el navegador: no pesa en SSR ni en las páginas que no animan.
 * - Todo corre dentro de `gsap.context` atado al host del componente: al destruirse, se revierte
 *   (ScrollTriggers, SplitText y estilos en línea incluidos).
 * - `MOVIMIENTO` es la única puerta a los desplazamientos: con `prefers-reduced-motion` no hay viaje en el
 *   espacio y el contenido queda visible desde el principio (la animación siempre parte de lo visible).
 */
export const MOVIMIENTO = '(prefers-reduced-motion: no-preference)';
export const ESCRITORIO = '(min-width: 1024px)';
/** La curva de llegada común: desacelera fuerte y se asienta. */
export const LLEGADA = 'expo.out';

export type Gsap = typeof import('gsap').gsap;
export type Herramientas = {
  gsap: Gsap;
  ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger;
  SplitText: typeof import('gsap/SplitText').SplitText;
  /** El elemento host del componente (raíz para los selectores). */
  raiz: HTMLElement;
};

let cargado: Promise<Omit<Herramientas, 'raiz'>> | null = null;

function cargar(): Promise<Omit<Herramientas, 'raiz'>> {
  cargado ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('gsap/SplitText')]).then(
    ([{ gsap }, { ScrollTrigger }, { SplitText }]) => {
      gsap.registerPlugin(ScrollTrigger, SplitText);
      return { gsap, ScrollTrigger, SplitText };
    },
  );
  return cargado;
}

/**
 * Programa un momento de movimiento para el componente que lo llama (en su constructor).
 * `animar` recibe GSAP y el host; lo que cree queda dentro de un contexto que se revierte al destruir.
 * Solo corre con `prefers-reduced-motion: no-preference`.
 */
export function momento(animar: (h: Herramientas) => void): void {
  const host = inject(ElementRef<HTMLElement>);
  const destroy = inject(DestroyRef);
  let revertir: (() => void) | undefined;
  let vivo = true;
  destroy.onDestroy(() => {
    vivo = false;
    revertir?.();
  });
  afterNextRender(() => {
    if (!matchMedia(MOVIMIENTO).matches) return;
    cargar().then((t) => {
      if (!vivo) return;
      const raiz = host.nativeElement as HTMLElement;
      // Espera la fuente: partir texto con la de respaldo y luego con la real lo anima dos veces.
      document.fonts.ready.then(() => {
        if (!vivo) return;
        const ctx = t.gsap.context(() => animar({ ...t, raiz }), raiz);
        revertir = () => ctx.revert();
      });
    });
  });
}

/** Titular que entra por palabras, cada una desde detrás de su máscara (lo usan las cuatro líneas). */
export function porPalabras(h: Herramientas, selector: string, opciones: { retraso?: number; stagger?: number } = {}) {
  const el = h.raiz.querySelector(selector);
  if (!el) return null;
  const partido = h.SplitText.create(el, { type: 'words', mask: 'words' });
  return h.gsap.from(partido.words, {
    yPercent: 115,
    duration: 0.95,
    stagger: opciones.stagger ?? 0.06,
    delay: opciones.retraso ?? 0,
    ease: LLEGADA,
  });
}
