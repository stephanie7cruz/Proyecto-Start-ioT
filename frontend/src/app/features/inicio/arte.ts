import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { momento } from '../../core/motion/gsap';

/**
 * Arte original del paraguas Start, dibujado en SVG y animado con GSAP (PRODUCT.md › Capabilities).
 * Cada pieza se anima sola dentro de su propio contexto GSAP; con movimiento reducido queda el cuadro final.
 * Colores: tokens --x-* de styles/tokens/mundo2030.css.
 */

/** Generador pseudoaleatorio con semilla: el mismo cielo en el servidor y en el navegador. */
function azar(semilla: number) {
  return () => {
    semilla |= 0;
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/* ───────────────────────── Reactor (hero) ───────────────────────── */

const RAYOS = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2;
  const largo = i % 3 === 0 ? 286 : 262;
  return { x1: r2(300 + Math.cos(a) * 96), y1: r2(300 + Math.sin(a) * 96), x2: r2(300 + Math.cos(a) * largo), y2: r2(300 + Math.sin(a) * largo), fuerte: i % 9 === 0 };
});
/** Bobinas del núcleo: diez trapecios alrededor, como el reactor de un traje. */
const BOBINAS = Array.from({ length: 10 }, (_, i) => {
  const a0 = (i / 10) * Math.PI * 2 + 0.06;
  const a1 = ((i + 1) / 10) * Math.PI * 2 - 0.06;
  const p = (r: number, a: number) => `${r2(300 + Math.cos(a) * r)} ${r2(300 + Math.sin(a) * r)}`;
  return `M${p(58, a0)} L${p(84, a0 + 0.03)} A84 84 0 0 1 ${p(84, a1 - 0.03)} L${p(58, a1)} A58 58 0 0 0 ${p(58, a0)}Z`;
});
/** Arco de un anillo entre dos ángulos (grados). */
function arco(r: number, desde: number, hasta: number): string {
  const a = (desde * Math.PI) / 180;
  const b = (hasta * Math.PI) / 180;
  const large = hasta - desde > 180 ? 1 : 0;
  return `M${r2(300 + Math.cos(a) * r)} ${r2(300 + Math.sin(a) * r)} A${r} ${r} 0 ${large} 1 ${r2(300 + Math.cos(b) * r)} ${r2(300 + Math.sin(b) * r)}`;
}

@Component({
  selector: 'sio-reactor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 600 600" class="block size-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="re-nucleo" cx="50%" cy="50%" r="50%">
          <stop offset="0" class="s-nucleo" /><stop offset=".35" class="s-reactor" /><stop offset="1" class="s-transparente" />
        </radialGradient>
        <radialGradient id="re-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" class="s-reactor-40" /><stop offset=".5" class="s-reactor-10" /><stop offset="1" class="s-transparente" />
        </radialGradient>
        <filter id="re-luz" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <circle cx="300" cy="300" r="300" fill="url(#re-halo)" class="halo" />
      <g class="rayos">
        @for (r of rayos; track $index) {
          <line [attr.x1]="r.x1" [attr.y1]="r.y1" [attr.x2]="r.x2" [attr.y2]="r.y2" [class.fuerte]="r.fuerte" />
        }
      </g>
      <g class="anillo a1"><circle cx="300" cy="300" r="112" class="trazo" stroke-dasharray="2 7" /></g>
      <g class="anillo a2">
        <circle cx="300" cy="300" r="150" class="trazo tenue" stroke-dasharray="46 10 6 10" />
        <path [attr.d]="arcos[0]" class="resalte" />
      </g>
      <g class="anillo a3"><circle cx="300" cy="300" r="190" class="trazo" stroke-dasharray="1 9" stroke-width="3" /></g>
      <g class="anillo a4">
        <circle cx="300" cy="300" r="228" class="trazo tenue" stroke-dasharray="140 26 22 26" />
        <path [attr.d]="arcos[1]" class="resalte" /><path [attr.d]="arcos[2]" class="alerta" />
      </g>
      <g class="anillo a5"><circle cx="300" cy="300" r="268" class="trazo tenue" stroke-dasharray="3 3" /></g>
      <g class="nucleo" filter="url(#re-luz)">
        @for (b of bobinas; track $index) {
          <path [attr.d]="b" class="bobina" />
        }
        <circle cx="300" cy="300" r="46" fill="url(#re-nucleo)" class="corazon" />
        <circle cx="300" cy="300" r="22" class="centro" />
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; }
    .s-nucleo { stop-color: var(--x-reactor-nucleo); }
    .s-reactor { stop-color: var(--x-reactor); }
    .s-reactor-40 { stop-color: var(--x-reactor); stop-opacity: .38; }
    .s-reactor-10 { stop-color: var(--x-reactor-2); stop-opacity: .08; }
    .s-transparente { stop-color: var(--x-reactor-2); stop-opacity: 0; }
    .rayos line { stroke: var(--x-reactor); stroke-opacity: .1; stroke-width: .75; }
    .rayos line.fuerte { stroke-opacity: .3; }
    .trazo { fill: none; stroke: var(--x-reactor); stroke-width: 1.25; stroke-opacity: .55; }
    .trazo.tenue { stroke-opacity: .35; }
    .resalte { fill: none; stroke: var(--x-reactor-nucleo); stroke-width: 2.5; stroke-linecap: round; }
    .alerta { fill: none; stroke: var(--x-alerta); stroke-width: 2.5; stroke-linecap: round; }
    .bobina { fill: var(--x-reactor); fill-opacity: .1; stroke: var(--x-reactor); stroke-width: 1; stroke-opacity: .7; }
    .centro { fill: var(--x-reactor-nucleo); }
  `,
})
export class Reactor {
  protected readonly rayos = RAYOS;
  protected readonly bobinas = BOBINAS;
  protected readonly arcos = [arco(150, 200, 262), arco(228, -20, 48), arco(228, 120, 138)];

  constructor() {
    momento(({ gsap, raiz }) => {
      const q = (s: string) => raiz.querySelectorAll(s);
      const o = { svgOrigin: '300 300' };
      // Encendido: el núcleo prende y los anillos se arman de adentro hacia afuera.
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.from(q('.corazon, .centro'), { scale: 0, ...o, duration: 1.2 })
        .from(q('.bobina'), { opacity: 0, stagger: 0.05, duration: 0.5 }, 0.2)
        .from(q('.anillo'), { scale: 0.6, opacity: 0, rotation: -40, stagger: 0.09, duration: 1.6, ...o }, 0.3)
        .from(q('.rayos line'), { opacity: 0, stagger: { each: 0.008, from: 'random' }, duration: 0.6 }, 0.6);
      // Vida: cada anillo gira a su ritmo, el núcleo late, la alerta parpadea.
      [['.a1', 60], ['.a2', -90], ['.a3', 140], ['.a4', -200], ['.a5', 260]].forEach(([s, d]) =>
        gsap.to(q(s as string), { rotation: (d as number) > 0 ? 360 : -360, duration: Math.abs(d as number), ease: 'none', repeat: -1, ...o }),
      );
      gsap.to(q('.corazon'), { scale: 1.12, ...o, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(q('.halo'), { opacity: 0.6, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(q('.alerta'), { opacity: 0.2, duration: 0.5, ease: 'steps(1)', yoyo: true, repeat: -1, repeatDelay: 1.2 });
    });
  }
}

/* ───────────────────────── Llamas (Start IoT) ───────────────────────── */

/** Lengua de fuego: base ancha, punta que se inclina. */
function lengua(cx: number, base: number, ancho: number, alto: number, inclina: number): string {
  const x0 = cx - ancho / 2;
  const x1 = cx + ancho / 2;
  const tx = cx + inclina;
  const ty = base - alto;
  return `M${x0} ${base} C${x0 - ancho * 0.1} ${base - alto * 0.45} ${tx - ancho * 0.55} ${ty + alto * 0.35} ${tx} ${ty}
    C${tx + ancho * 0.25} ${ty + alto * 0.3} ${x1 + ancho * 0.15} ${base - alto * 0.5} ${x1} ${base} Q${cx} ${base + ancho * 0.18} ${x0} ${base}Z`;
}

@Component({
  selector: 'sio-llamas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 400 420" class="block size-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="ll-ext" x1="0" y1="1" x2="0" y2="0"><stop offset="0" class="c-iot" /><stop offset="1" class="c-iot-0" /></linearGradient>
        <linearGradient id="ll-med" x1="0" y1="1" x2="0" y2="0"><stop offset="0" class="c-iot2" /><stop offset="1" class="c-iot2-0" /></linearGradient>
        <linearGradient id="ll-int" x1="0" y1="1" x2="0" y2="0"><stop offset="0" class="c-blanco" /><stop offset=".6" class="c-iot3" /><stop offset="1" class="c-iot3-0" /></linearGradient>
        <radialGradient id="ll-brasa" cx="50%" cy="50%" r="50%"><stop offset="0" class="c-iot3" /><stop offset="1" class="c-iot-0" /></radialGradient>
        <filter id="ll-fuego" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence class="turb" type="fractalNoise" baseFrequency="0.012 0.045" numOctaves="3" seed="3" result="ruido" />
          <feDisplacementMap in="SourceGraphic" in2="ruido" scale="16" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="0.6" />
        </filter>
        <filter id="ll-luz"><feGaussianBlur stdDeviation="18" /></filter>
      </defs>
      <ellipse cx="200" cy="370" rx="150" ry="30" class="resplandor" filter="url(#ll-luz)" />
      <g filter="url(#ll-fuego)">
        <g class="capa ext">@for (d of ext; track $index) { <path [attr.d]="d" fill="url(#ll-ext)" /> }</g>
        <g class="capa med">@for (d of med; track $index) { <path [attr.d]="d" fill="url(#ll-med)" /> }</g>
        <g class="capa int"><path [attr.d]="int" fill="url(#ll-int)" /></g>
      </g>
      <g class="brasas">
        @for (b of brasas; track $index) {
          <circle [attr.cx]="b.x" [attr.cy]="b.y" [attr.r]="b.r" fill="url(#ll-brasa)" />
        }
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; }
    .c-iot { stop-color: var(--x-iot); } .c-iot-0 { stop-color: var(--x-iot); stop-opacity: 0; }
    .c-iot2 { stop-color: var(--x-iot-2); } .c-iot2-0 { stop-color: var(--x-iot-2); stop-opacity: 0; }
    .c-iot3 { stop-color: var(--x-iot-3); } .c-iot3-0 { stop-color: var(--x-iot-3); stop-opacity: 0; }
    .c-blanco { stop-color: var(--x-tinta); }
    .resplandor { fill: var(--x-iot); opacity: .55; }
    .capa { transform-box: fill-box; transform-origin: 50% 100%; }
  `,
})
export class Llamas {
  protected readonly ext = [lengua(200, 380, 250, 330, -20), lengua(120, 380, 130, 220, -30), lengua(285, 380, 140, 250, 26)];
  protected readonly med = [lengua(200, 380, 170, 270, 14), lengua(150, 380, 90, 170, -18), lengua(255, 380, 96, 190, 20)];
  protected readonly int = lengua(200, 382, 100, 190, -6);
  protected readonly brasas = (() => {
    const r = azar(7);
    return Array.from({ length: 22 }, () => ({ x: r2(110 + r() * 180), y: r2(150 + r() * 220), r: r2(1.5 + r() * 3.5) }));
  })();

  constructor() {
    momento(({ gsap, raiz }) => {
      const q = (s: string) => raiz.querySelectorAll(s);
      // El ruido del filtro se desplaza: las lenguas ondulan como fuego real.
      gsap.to(q('.turb'), { attr: { baseFrequency: '0.016 0.07' }, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(q('.turb'), { attr: { seed: 40 }, duration: 6, ease: 'steps(40)', repeat: -1 });
      gsap.to(q('.ext'), { scaleY: 1.08, scaleX: 0.96, duration: 0.9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(q('.med'), { scaleY: 0.92, scaleX: 1.05, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(q('.int'), { scaleY: 1.12, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.to(q('.resplandor'), { opacity: 0.85, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      // Brasas que suben y se apagan.
      q('.brasas circle').forEach((c, i) =>
        gsap.fromTo(c, { y: 0, opacity: 0 }, { y: -220 - (i % 5) * 30, x: (i % 2 ? 1 : -1) * (10 + (i % 4) * 8), opacity: 1, duration: 2.4 + (i % 6) * 0.4, ease: 'power1.out', repeat: -1, delay: i * 0.17, keyframes: { opacity: [0, 1, 0] } }),
      );
    });
  }
}

/* ───────────────────────── Galaxia (Start AI) ───────────────────────── */

@Component({
  selector: 'sio-galaxia',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" class="block size-full" aria-hidden="true">
      <defs>
        <radialGradient id="ga-neb1" cx="50%" cy="50%" r="50%"><stop offset="0" class="c-ai2" /><stop offset="1" class="c-0" /></radialGradient>
        <radialGradient id="ga-neb2" cx="50%" cy="50%" r="50%"><stop offset="0" class="c-ai" /><stop offset="1" class="c-0" /></radialGradient>
        <radialGradient id="ga-nucleo" cx="50%" cy="50%" r="50%"><stop offset="0" class="c-blanco" /><stop offset=".25" class="c-ai" /><stop offset="1" class="c-0" /></radialGradient>
        <filter id="ga-niebla"><feGaussianBlur stdDeviation="60" /></filter>
        <filter id="ga-brillo"><feGaussianBlur stdDeviation="1.4" /></filter>
      </defs>
      <g class="nebulosa" filter="url(#ga-niebla)">
        <ellipse cx="380" cy="300" rx="420" ry="220" fill="url(#ga-neb1)" opacity=".55" />
        <ellipse cx="1120" cy="640" rx="380" ry="200" fill="url(#ga-neb2)" opacity=".22" />
        <ellipse cx="900" cy="180" rx="300" ry="140" fill="url(#ga-neb1)" opacity=".35" />
      </g>
      <g class="capa-estrellas lejos">
        @for (e of lejos; track $index) { <circle [attr.cx]="e.x" [attr.cy]="e.y" [attr.r]="e.r" [attr.opacity]="e.o" class="estrella" /> }
      </g>
      <g class="espiral" transform="translate(1120 210) rotate(-24) scale(1 .42)">
        @for (p of espiral; track $index) { <circle [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="p.r" [attr.opacity]="p.o" [class]="p.oro ? 'brazo-oro' : 'brazo'" /> }
        <circle r="70" fill="url(#ga-nucleo)" />
      </g>
      <g class="capa-estrellas cerca">
        @for (e of cerca; track $index) {
          <g [attr.transform]="'translate(' + e.x + ' ' + e.y + ')'" class="titila">
            <circle [attr.r]="e.r" class="estrella" filter="url(#ga-brillo)" />
            @if (e.cruz) { <path [attr.d]="'M-' + e.r * 5 + ' 0H' + e.r * 5 + 'M0 -' + e.r * 5 + 'V' + e.r * 5" class="destello" /> }
          </g>
        }
      </g>
      <path class="fugaz" d="M1200 80 L1020 190" />
    </svg>
  `,
  styles: `
    :host { display: block; }
    .c-ai { stop-color: var(--x-ai); } .c-ai2 { stop-color: var(--x-ai-2); } .c-blanco { stop-color: var(--x-tinta); }
    .c-0 { stop-color: var(--x-ai-fondo); stop-opacity: 0; }
    .estrella { fill: var(--x-tinta); }
    .brazo { fill: var(--x-tinta); } .brazo-oro { fill: var(--x-ai); }
    .destello { stroke: var(--x-tinta); stroke-width: .6; stroke-opacity: .7; }
    .fugaz { stroke: var(--x-tinta); stroke-width: 1.5; stroke-linecap: round; stroke-dasharray: 60 400; stroke-dashoffset: 60; opacity: 0; }
  `,
})
export class Galaxia {
  private readonly r = azar(2030);
  protected readonly lejos = Array.from({ length: 260 }, () => ({ x: r2(this.r() * 1440), y: r2(this.r() * 900), r: r2(0.3 + this.r() * 0.9), o: r2(0.2 + this.r() * 0.6) }));
  protected readonly cerca = Array.from({ length: 34 }, () => ({ x: r2(this.r() * 1440), y: r2(this.r() * 900), r: r2(1 + this.r() * 1.6), cruz: this.r() > 0.6 }));
  /** Dos brazos en espiral logarítmica, con polvo dorado en los bordes. */
  protected readonly espiral = Array.from({ length: 420 }, (_, i) => {
    const brazo = i % 2;
    const t = (i / 420) * 4.2 + this.r() * 0.25;
    const radio = 14 * Math.exp(0.42 * t) + this.r() * 18;
    const a = t + brazo * Math.PI + (this.r() - 0.5) * 0.5;
    return { x: r2(Math.cos(a) * radio), y: r2(Math.sin(a) * radio), r: r2(0.6 + this.r() * 1.8), o: r2(0.25 + this.r() * 0.6), oro: this.r() > 0.72 };
  });

  constructor() {
    momento(({ gsap, raiz, ScrollTrigger }) => {
      const q = (s: string) => raiz.querySelectorAll(s);
      gsap.to(q('.espiral'), { rotation: '+=360', svgOrigin: '0 0', duration: 240, ease: 'none', repeat: -1 });
      q('.titila').forEach((s, i) => gsap.to(s, { opacity: 0.25, duration: 0.8 + (i % 7) * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.11 }));
      gsap.timeline({ repeat: -1, repeatDelay: 5, delay: 2 })
        .set(q('.fugaz'), { opacity: 1, strokeDashoffset: 60 })
        .to(q('.fugaz'), { strokeDashoffset: -340, duration: 0.9, ease: 'power2.in' })
        .to(q('.fugaz'), { opacity: 0, duration: 0.2 }, '-=0.2');
      // Paralaje: las capas cercanas viajan más que las lejanas al bajar.
      const st = { trigger: raiz, start: 'top bottom', end: 'bottom top', scrub: true };
      gsap.to(q('.lejos'), { y: -40, ease: 'none', scrollTrigger: st });
      gsap.to(q('.cerca'), { y: -140, ease: 'none', scrollTrigger: st });
      gsap.to(q('.nebulosa'), { y: -80, ease: 'none', scrollTrigger: st });
      void ScrollTrigger;
    });
  }
}

/* ───────────────────────── Sonda (Start AI) ───────────────────────── */

/** Los 18 hexágonos del espejo: dos anillos de un panal, sin el del centro. */
const HEX = (() => {
  const lado = 30;
  const w = Math.sqrt(3) * lado;
  const out: { d: string; i: number }[] = [];
  let i = 0;
  for (let q = -2; q <= 2; q++) {
    for (let r = -2; r <= 2; r++) {
      const s = -q - r;
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) > 2 || (q === 0 && r === 0)) continue;
      const cx = 300 + w * (q + r / 2);
      const cy = 200 + lado * 1.5 * r;
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        return `${r2(cx + Math.cos(a) * (lado - 1.6))},${r2(cy + Math.sin(a) * (lado - 1.6))}`;
      });
      out.push({ d: pts.join(' '), i: i++ });
    }
  }
  return out;
})();

@Component({
  selector: 'sio-sonda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 600 520" class="block size-full overflow-visible" role="img" aria-label="Telescopio espacial con espejo dorado de 18 segmentos">
      <defs>
        <linearGradient id="so-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="c-oro-claro" /><stop offset=".5" class="c-oro" /><stop offset="1" class="c-oro-osc" /></linearGradient>
        <linearGradient id="so-brillo" x1="0" y1="0" x2="1" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" class="c-0" /><stop offset=".5" class="c-blanco" /><stop offset="1" class="c-0" />
        </linearGradient>
        <linearGradient id="so-escudo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="c-escudo" /><stop offset="1" class="c-escudo-2" /></linearGradient>
        <clipPath id="so-espejo">@for (h of hex; track h.i) { <polygon [attr.points]="h.d" /> }</clipPath>
        <filter id="so-luz" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <g class="nave">
        <!-- Parasol de cinco capas -->
        <g class="parasol">
          @for (c of capas; track $index) {
            <polygon [attr.points]="c" fill="url(#so-escudo)" class="capa" />
          }
        </g>
        <!-- Bus y paneles -->
        <rect x="270" y="372" width="60" height="34" rx="4" class="bus" />
        <rect x="190" y="410" width="80" height="20" rx="2" class="panel" /><rect x="330" y="410" width="80" height="20" rx="2" class="panel" />
        <!-- Torre y espejo -->
        <path d="M300 372 V300" class="puntal" />
        <g filter="url(#so-luz)" class="espejo">
          @for (h of hex; track h.i) { <polygon [attr.points]="h.d" fill="url(#so-oro)" class="hex" /> }
          <rect x="120" y="60" width="140" height="300" fill="url(#so-brillo)" clip-path="url(#so-espejo)" class="reflejo" opacity=".75" />
        </g>
        <!-- Espejo secundario en su trípode -->
        <path d="M228 120 L300 40 M372 120 L300 40 M300 290 L300 40" class="puntal fino" />
        <circle cx="300" cy="40" r="9" class="secundario" />
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; }
    .c-oro-claro { stop-color: var(--x-ed-sol); } .c-oro { stop-color: var(--x-ai-oro); } .c-oro-osc { stop-color: var(--x-ai-oro-2); }
    .c-blanco { stop-color: var(--x-tinta); stop-opacity: .9; } .c-0 { stop-color: var(--x-tinta); stop-opacity: 0; }
    .c-escudo { stop-color: var(--x-iot-3); stop-opacity: .55; } .c-escudo-2 { stop-color: var(--x-ai-2); stop-opacity: .35; }
    .hex { stroke: var(--x-ai-oro-2); stroke-width: 1; }
    .capa { stroke: var(--x-tinta); stroke-opacity: .25; stroke-width: 1; }
    .bus { fill: var(--x-grafito); stroke: var(--x-tinta-suave); stroke-width: 1; }
    .panel { fill: var(--x-ai-2); fill-opacity: .4; stroke: var(--x-tinta-suave); stroke-width: 1; }
    .puntal { stroke: var(--x-tinta-suave); stroke-width: 3; fill: none; }
    .puntal.fino { stroke-width: 1.6; }
    .secundario { fill: var(--x-ai); stroke: var(--x-ai-oro-2); }
  `,
})
export class Sonda {
  protected readonly hex = HEX;
  /** Capas del parasol: rombos alargados, cada una un poco más alta y separada. */
  protected readonly capas = [0, 1, 2, 3, 4].map((k) => {
    const y = 400 - k * 7;
    return `${40 + k * 6},${y} 300,${y - 46 + k * 2} ${560 - k * 6},${y} 300,${y + 60 - k * 3}`;
  });

  constructor() {
    momento(({ gsap, raiz }) => {
      const q = (s: string) => raiz.querySelectorAll(s);
      // El espejo se despliega segmento a segmento, como en el espacio.
      gsap.from(q('.hex'), { scale: 0, transformOrigin: '50% 50%', opacity: 0, stagger: { each: 0.06, from: 'center' }, duration: 0.9, ease: 'back.out(1.6)', scrollTrigger: { trigger: raiz, start: 'top 75%' } });
      gsap.from(q('.capa'), { scaleX: 0.2, transformOrigin: '50% 50%', opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: raiz, start: 'top 75%' } });
      gsap.to(q('.nave'), { y: -14, rotation: 1.5, svgOrigin: '300 260', duration: 5, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      gsap.fromTo(q('.reflejo'), { x: -160 }, { x: 360, duration: 2.6, ease: 'power2.inOut', repeat: -1, repeatDelay: 2.4 });
    });
  }
}

/* ───────────────────────── Destello (Edifica) ───────────────────────── */

@Component({
  selector: 'sio-destello',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 400 300" class="block size-full overflow-visible" aria-hidden="true">
      <defs><filter id="de-luz" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <path d="M20 250 C90 240 120 200 170 190 S250 120 290 110 S350 60 380 40" class="meta" />
      <path d="M20 250 C90 240 120 200 170 190 S250 120 290 110 S350 60 380 40 V300 H20Z" class="area" />
      <g filter="url(#de-luz)">
        @for (e of estrellas; track $index) {
          <path [attr.d]="e.d" class="chispa" [attr.transform]="'translate(' + e.x + ' ' + e.y + ') scale(' + e.s + ')'" />
        }
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; }
    .meta { fill: none; stroke: var(--x-ed-3); stroke-width: 3; stroke-linecap: round; }
    .area { fill: var(--x-ed-2); opacity: .18; }
    .chispa { fill: var(--x-ed-sol); transform-box: fill-box; transform-origin: 50% 50%; }
  `,
})
export class Destello {
  private readonly d = 'M0 -20 C2 -4 4 -2 20 0 C4 2 2 4 0 20 C-2 4 -4 2 -20 0 C-4 -2 -2 -4 0 -20Z';
  protected readonly estrellas = [
    { x: 380, y: 40, s: 1.6 }, { x: 290, y: 110, s: 0.8 }, { x: 170, y: 190, s: 0.6 }, { x: 330, y: 30, s: 0.5 }, { x: 240, y: 70, s: 0.4 },
  ].map((e) => ({ ...e, d: this.d }));

  constructor() {
    momento(({ gsap, raiz }) => {
      const q = (s: string) => raiz.querySelectorAll(s);
      const meta = raiz.querySelector('.meta') as SVGPathElement;
      const largo = meta.getTotalLength();
      gsap.fromTo(meta, { strokeDasharray: largo, strokeDashoffset: largo }, { strokeDashoffset: 0, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: raiz, start: 'top 80%' } });
      q('.chispa').forEach((c, i) => gsap.to(c, { rotation: 90, scale: 1.25, duration: 1.2 + i * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    });
  }
}

/* ───────────────────────── Ruta (DriveFlow) ───────────────────────── */

@Component({
  selector: 'sio-ruta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 400 300" class="block size-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="ru-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="c-df" /><stop offset="1" class="c-df2" /></linearGradient>
        <filter id="ru-luz" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <g filter="url(#ru-luz)">
        @for (l of lineas; track $index) {
          <path [attr.d]="l.d" class="via" [attr.stroke-width]="l.w" [attr.opacity]="l.o" stroke="url(#ru-g)" />
        }
        <circle cx="330" cy="70" r="7" class="punto" /><circle cx="330" cy="70" r="16" class="onda" />
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; }
    .c-df { stop-color: var(--x-df); } .c-df2 { stop-color: var(--x-df-2); }
    .via { fill: none; stroke-linecap: round; stroke-dasharray: 80 400; }
    .punto { fill: var(--x-df-2); } .onda { fill: none; stroke: var(--x-df-2); stroke-width: 2; transform-box: fill-box; transform-origin: 50% 50%; }
  `,
})
export class Ruta {
  protected readonly lineas = [
    { d: 'M-20 260 C80 250 140 180 220 150 S300 90 330 70', w: 4, o: 1 },
    { d: 'M-20 280 C90 270 160 210 240 175 S330 120 420 90', w: 2, o: 0.6 },
    { d: 'M-20 230 C70 220 120 160 190 130 S280 60 420 40', w: 2, o: 0.45 },
    { d: 'M-20 295 C110 290 200 240 280 210 S360 170 420 150', w: 1.5, o: 0.35 },
  ];

  constructor() {
    momento(({ gsap, raiz }) => {
      const q = (s: string) => raiz.querySelectorAll(s);
      q('.via').forEach((v, i) => gsap.fromTo(v, { strokeDashoffset: 480 }, { strokeDashoffset: 0, duration: 1.4 + i * 0.35, ease: 'none', repeat: -1 }));
      gsap.fromTo(q('.onda'), { scale: 0.6, opacity: 1 }, { scale: 2.4, opacity: 0, duration: 1.6, ease: 'expo.out', repeat: -1 });
    });
  }
}

/* ───────────────────────── Plataforma (vitrina del kit) ───────────────────────── */

@Component({
  selector: 'sio-plataforma',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 600 160" class="block size-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="pl-luz" cx="50%" cy="50%" r="50%"><stop offset="0" class="c-iot" /><stop offset="1" class="c-0" /></radialGradient>
        <filter id="pl-blur"><feGaussianBlur stdDeviation="10" /></filter>
      </defs>
      <ellipse cx="300" cy="96" rx="250" ry="44" fill="url(#pl-luz)" filter="url(#pl-blur)" class="luz" />
      <ellipse cx="300" cy="80" rx="230" ry="40" class="disco" />
      <ellipse cx="300" cy="80" rx="230" ry="40" class="borde" />
      <g class="giro"><ellipse cx="300" cy="80" rx="196" ry="33" class="marcas" /></g>
      <ellipse cx="300" cy="80" rx="150" ry="25" class="interior" />
    </svg>
  `,
  styles: `
    :host { display: block; }
    .c-iot { stop-color: var(--x-iot); stop-opacity: .55; } .c-0 { stop-color: var(--x-iot); stop-opacity: 0; }
    .disco { fill: var(--x-papel); }
    .borde { fill: none; stroke: var(--x-iot); stroke-width: 2.5; }
    .marcas { fill: none; stroke: var(--x-iot-2); stroke-width: 2; stroke-dasharray: 2 14; }
    .interior { fill: none; stroke: var(--x-grafito-suave); stroke-opacity: .25; }
  `,
})
export class Plataforma {
  readonly activa = input(false);
  constructor() {
    momento(({ gsap, raiz }) => {
      gsap.to(raiz.querySelector('.marcas'), { strokeDashoffset: -320, duration: 8, ease: 'none', repeat: -1 });
      gsap.to(raiz.querySelector('.luz'), { opacity: 0.6, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    });
  }
}
