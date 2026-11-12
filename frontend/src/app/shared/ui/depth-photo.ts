import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

const VERT = `attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
// Desplaza cada píxel según su profundidad (blanco = cerca) y la posición del puntero. Imagen en "contain".
const FRAG = `precision mediump float;varying vec2 uv;uniform sampler2D img,dep;uniform vec2 m,scale;uniform float k;
void main(){vec2 c=(uv-.5)*scale+.5;if(c.x<0.||c.x>1.||c.y<0.||c.y>1.){gl_FragColor=vec4(0.);return;}
float d=texture2D(dep,c).r;vec2 o=c+m*(d-.5)*k;gl_FragColor=texture2D(img,clamp(o,0.,1.));}`;

/**
 * Foto con profundidad (experiencia inmersiva, capa A).
 * Con `depth` (mapa de Depth Anything 3 de media-forge): parallax 2.5D en WebGL con el puntero o el giroscopio.
 * Sin mapa: inclinación 3D suave por CSS. Sin WebGL, sin JS (SSR) o con prefers-reduced-motion: la foto normal.
 * La <img> siempre está en el DOM: es el LCP, el texto alternativo y el respaldo.
 */
@Component({
  selector: 'sio-depth-photo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="absolute inset-0 transition-transform duration-200 ease-out will-change-transform" [style.transform]="tilt()">
      <img
        [src]="src()"
        [alt]="alt()"
        [attr.fetchpriority]="priority() ? 'high' : null"
        [attr.loading]="priority() ? 'eager' : 'lazy'"
        decoding="async"
        class="size-full object-contain transition-opacity duration-300"
        [class.opacity-0]="webgl()"
      />
      <canvas #canvas class="pointer-events-none absolute inset-0 size-full" [class.hidden]="!webgl()" aria-hidden="true"></canvas>
    </div>
  `,
  host: {
    class: 'relative block overflow-hidden [perspective:900px]',
    '(pointermove)': 'mover($event)',
    '(pointerleave)': 'soltar()',
  },
})
export class SioDepthPhoto {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  /** URL del mapa de profundidad (escala de grises, misma proporción que la foto). */
  readonly depth = input<string | null | undefined>(null);
  /** Intensidad del desplazamiento (0–0.1). */
  readonly strength = input(0.045);
  readonly priority = input(false, { transform: booleanAttribute });

  protected readonly webgl = signal(false);
  protected readonly tilt = signal('');

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly quieto = this.browser && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private objetivo = { x: 0, y: 0 };
  private actual = { x: 0, y: 0 };
  private dibujar: (() => void) | null = null;
  private raf = 0;

  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    const destroy = this.destroyRef;
    afterNextRender(() => {
      if (this.quieto || !this.depth()) return;
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        this.iniciarWebgl();
      }, { rootMargin: '200px' });
      io.observe(this.host.nativeElement);
      const giro = (ev: DeviceOrientationEvent) => {
        if (ev.gamma == null || ev.beta == null) return;
        this.objetivo = { x: Math.max(-1, Math.min(1, ev.gamma / 30)), y: Math.max(-1, Math.min(1, (ev.beta - 45) / 30)) };
        this.animar();
      };
      addEventListener('deviceorientation', giro);
      destroy.onDestroy(() => {
        io.disconnect();
        removeEventListener('deviceorientation', giro);
        cancelAnimationFrame(this.raf);
      });
    });
  }

  protected mover(e: PointerEvent): void {
    if (this.quieto || e.pointerType === 'touch') return;
    const r = this.host.nativeElement.getBoundingClientRect();
    this.objetivo = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
    if (this.webgl()) this.animar();
    else if (!this.depth()) this.tilt.set(`rotateX(${-this.objetivo.y * 5}deg) rotateY(${this.objetivo.x * 7}deg) scale(1.02)`);
  }

  protected soltar(): void {
    this.objetivo = { x: 0, y: 0 };
    if (this.webgl()) this.animar();
    else this.tilt.set('');
  }

  private animar(): void {
    if (this.raf || !this.dibujar) return;
    const paso = () => {
      this.actual.x += (this.objetivo.x - this.actual.x) * 0.12;
      this.actual.y += (this.objetivo.y - this.actual.y) * 0.12;
      this.dibujar!();
      const quieto = Math.abs(this.objetivo.x - this.actual.x) + Math.abs(this.objetivo.y - this.actual.y) < 0.002;
      this.raf = quieto ? 0 : requestAnimationFrame(paso);
    };
    this.raf = requestAnimationFrame(paso);
  }

  private async iniciarWebgl(): Promise<void> {
    const cv = this.canvas().nativeElement;
    const gl = cv.getContext('webgl', { premultipliedAlpha: false, alpha: true });
    if (!gl) return;
    const cargar = (url: string) =>
      new Promise<HTMLImageElement>((ok, mal) => {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.onload = () => ok(i);
        i.onerror = mal;
        i.src = url;
      });
    let foto: HTMLImageElement, mapa: HTMLImageElement;
    try {
      [foto, mapa] = await Promise.all([cargar(this.src()), cargar(this.depth()!)]);
    } catch {
      return; // sin CORS o sin mapa: queda la foto normal
    }
    const sh = (tipo: number, src: string) => {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    [foto, mapa].forEach((im, n) => {
      gl.activeTexture(gl.TEXTURE0 + n);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    });
    gl.uniform1i(gl.getUniformLocation(prog, 'img'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'dep'), 1);
    const uM = gl.getUniformLocation(prog, 'm');
    const uS = gl.getUniformLocation(prog, 'scale');
    gl.uniform1f(gl.getUniformLocation(prog, 'k'), this.strength());
    this.dibujar = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
        gl.viewport(0, 0, w, h);
      }
      const rc = w / h, ri = foto.width / foto.height; // object-fit: contain
      gl.uniform2f(uS, rc > ri ? rc / ri : 1, rc > ri ? 1 : ri / rc);
      gl.uniform2f(uM, -this.actual.x, -this.actual.y);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    // Primero se muestra el canvas (oculto mide 0×0) y se dibuja en el siguiente frame; se redibuja al cambiar de tamaño.
    this.webgl.set(true);
    requestAnimationFrame(() => this.dibujar!());
    const ro = new ResizeObserver(() => this.dibujar!());
    ro.observe(cv);
    this.destroyRef.onDestroy(() => ro.disconnect());
  }
}
