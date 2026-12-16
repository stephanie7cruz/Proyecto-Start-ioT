import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, PLATFORM_ID, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { whatsapp } from '../../core/brand/empresa';
import { CartService } from '../../core/cart/cart.service';
import { Producto, TiendaService } from '../../core/services/tienda.service';
import { CopPipe, UiButton, UiIcon, UiIconButton } from '../../shared/ui';
import { ACTIVOS, ActivoId, Equipo, accesoriosDe, cld, deDropi, equiposDeEspacio, nombreVisible, funcionaCon, nombreCategoria, paraQue, rastreadoresDe, requisitosDe } from './configurador.data';
import { SioKit3d } from './kit-3d';
import { SioKitFoto, TarjetaKit } from './kit-foto';

/** Kit guardado: lo que el usuario eligió para un activo y cuántas unidades. */
export interface Kit {
  id: number;
  activo: ActivoId;
  equipos: Equipo[];
  cantidad: number;
}

const KITS_KEY = 'siot-kits-v1';

/**
 * Configurador "Personaliza tu kit". IOT-KIT-02 (Cristian, 15 dic 2026: «la UI es horrible, no es usable»): una
 * pantalla sin scroll. Escritorio: visor a la izquierda y panel a la derecha (GPS, equipos, total y una sola acción).
 * Celular: visor arriba (45dvh) y el panel debajo como hoja; solo se desplaza la lista. Tocar un equipo abre su
 * detalle dentro del panel y lo resalta en el visor. Paso 2: resumen → carrito. Solo hardware, sin instalación.
 */
const UNIDAD: Partial<Record<ActivoId, string>> = { flotas: 'vehículo de la flota', carga: 'envío', negocio: 'oficina o local', personas: 'persona', mascotas: 'mascota' };

@Component({
  selector: 'app-personaliza',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CopPipe, SioKit3d, SioKitFoto, UiButton, UiIcon, UiIconButton],
  templateUrl: './personaliza.html',
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  // Entradas y salidas cortas (200-300 ms, ease-out) al cambiar de equipo; con reduced-motion, sin animación.
  styles: `
    .desliza { mask-image: linear-gradient(to bottom, var(--p-white) calc(100% - 2.5rem), transparent); }
    .sin-barra { scrollbar-width: none; }
    .tarjeta { transition: border-color .2s ease-out, background-color .2s ease-out, transform .2s ease-out; }
    .tarjeta:active { transform: scale(.98); }
    .previa-entra { animation: aparece .26s cubic-bezier(.16, 1, .3, 1); }
    .previa-sale { animation: desaparece .2s ease-in forwards; }
    .fila-entra { animation: aparece .24s cubic-bezier(.16, 1, .3, 1); }
    .marca-entra { animation: aparece .2s ease-out; }
    .detalle-entra { animation: sube .28s cubic-bezier(.16, 1, .3, 1); }
    .detalle-sale { animation: baja .2s ease-in forwards; }
    @keyframes aparece { from { opacity: 0; transform: scale(.94); } }
    @keyframes desaparece { to { opacity: 0; transform: scale(.94); } }
    @keyframes sube { from { opacity: 0; transform: translateY(24px); } }
    @keyframes baja { to { opacity: 0; transform: translateY(24px); } }
    @media (prefers-reduced-motion: reduce) {
      .tarjeta { transition: none; }
      .previa-entra, .previa-sale, .fila-entra, .marca-entra, .detalle-entra, .detalle-sale { animation: none; }
    }
  `,
})
export class Personaliza {
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly cart = inject(CartService);
  protected readonly tienda = inject(TiendaService);

  /** ?activo=moto (withComponentInputBinding). */
  readonly activo = input<string>();
  /** ?equipo=strt3: llega elegido. */
  readonly equipo = input<string>();
  /** Dentro del inicio: sin h1 y sin tocar la URL. */
  readonly embebido = input(false);
  private equipoAplicado = false;

  /**
   * Solo los escenarios con equipos para elegir. Antes salían los 11 y «Mascotas» no tenía ninguno: el kit prometía lo
   * que no existe (prueba de usuario de QE, 2026-12-15). Mientras el catálogo carga, o si se cae, se muestran todos.
   * El elegido se queda aunque no tenga equipos (llegó por ?activo=): la lista dice que no hay y ofrece WhatsApp.
   */
  protected readonly activos = computed(() => {
    const cat = this.catalogo();
    if (!cat.length) return ACTIVOS;
    return ACTIVOS.filter((a) =>
      a.id === this.activoId() ||
      (a.grupo === 'espacio' ? equiposDeEspacio(a.id, cat) : rastreadoresDe(a.id, cat, a.puntos.length - 1)).length > 0,
    );
  });
  protected readonly paraQue = paraQue;
  protected readonly whatsappKit = (activo: string) => whatsapp('Hola, quiero armar un kit para ' + activo.toLowerCase() + '. ¿Qué me recomiendan?');
  protected readonly cld = cld;
  protected readonly nombreCategoria = nombreCategoria;

  private readonly catalogo = toSignal(this.tienda.productos$, { initialValue: [] as Producto[] });

  protected readonly paso = signal<1 | 2>(1);
  protected readonly activoId = signal<ActivoId>('carro');
  private readonly gpsIdx = signal<Record<string, number>>({});
  /** Selección en curso por activo. */
  private readonly sel = signal<Record<string, string[]>>({});
  protected readonly cantidad = signal(1);
  /** Último equipo tocado: la ficha lo muestra siempre. */
  protected readonly fichaDe = signal<Equipo | null>(null);
  /** Hoja inferior con la ficha (móvil). */
  protected readonly hoja = signal(false);
  /** Kit abierto en el lienzo para editar (id) o null si se arma uno nuevo. */
  protected readonly editando = signal<number | null>(null);

  protected readonly kits = signal<Kit[]>(this.leerKits());
  protected readonly agregadoCarrito = signal(false);
  /** Lo que se pasó al carrito: el resumen lo sigue mostrando. */
  private readonly enviado = signal<Kit[] | null>(null);
  protected readonly kitsResumen = computed(() => this.enviado() ?? this.kits());
  protected readonly totalResumen = computed(() => this.kitsResumen().reduce((t, k) => t + this.subtotal(k), 0));
  /** Aviso cuando un accesorio agrega su GPS solo. */
  protected readonly avisoGps = signal('');

  protected readonly cfg = computed(() => ACTIVOS.find((a) => a.id === this.activoId())!);
  protected readonly esEspacio = computed(() => this.cfg().grupo === 'espacio');
  /** Rastreadores del escenario: el panel los muestra todos para elegir (antes, un «⟳ Otro GPS» que nadie veía). */
  protected readonly gpsLista = computed(() => rastreadoresDe(this.cfg().id, this.catalogo(), this.cfg().puntos.length - 1));
  protected readonly gps = computed(() => {
    const l = this.gpsLista();
    return l.length ? l[(this.gpsIdx()[this.activoId()] ?? 0) % l.length] : undefined;
  });
  /** Opción mostrada por tipo de equipo (clave activo:categoría): «Otra opción» la recorre. */
  private readonly variante = signal<Record<string, number>>({});
  private readonly accesorios = computed(() =>
    this.esEspacio() ? [] : this.unoPorTipo(accesoriosDe(this.activoId(), this.gps(), this.catalogo()).filter((e) => !(deDropi(e) && e.categoria === 'ACCESORIO'))),
  );
  protected readonly sinCupo = computed(() => Math.max(0, this.accesorios().length - (this.cfg().puntos.length - 1)));
  protected readonly tarjetas = computed<TarjetaKit[]>(() => {
    const c = this.cfg();
    const elegidos = this.sel()[c.id] ?? [];
    const equipos = this.esEspacio()
      ? this.unoPorTipo(equiposDeEspacio(c.id, this.catalogo()), true).slice(0, Math.min(6, c.puntos.length))
      : [this.gps(), ...this.accesorios().slice(0, c.puntos.length - 1)].filter((e): e is Equipo => !!e);
    return equipos.map((e, i) => ({ equipo: e, punto: c.puntos[i], seleccionado: elegidos.includes(e.slug), gps: e.categoria === 'GPS' && i === 0 }));
  });
  /**
   * Con el catálogo de Dropi hay decenas de equipos por espacio: se muestra uno por tipo (el que el usuario eligió o,
   * si no, la opción que esté viendo). Los productos propios (no Dropi) se muestran todos, como antes.
   */
  private unoPorTipo(lista: Equipo[], todos = false): Equipo[] {
    const agrupa = (e: Equipo) => todos || deDropi(e);
    const a = this.activoId();
    const elegidos = this.sel()[a] ?? [];
    const grupos = new Map<string, Equipo[]>();
    for (const e of lista.filter(agrupa)) grupos.set(e.categoria, [...(grupos.get(e.categoria) ?? []), e]);
    const vistos = new Set<string>();
    const out: Equipo[] = [];
    for (const e of lista) {
      const g = grupos.get(e.categoria);
      // Los mock son de referencia: si ya hay productos reales de ese tipo, no se muestran.
      if (!agrupa(e)) {
        if (!(e.origen === 'mock' && g)) out.push(e);
        continue;
      }
      if (vistos.has(e.categoria)) continue;
      vistos.add(e.categoria);
      out.push(g!.find((x) => elegidos.includes(x.slug)) ?? g![(this.variante()[a + ':' + e.categoria] ?? 0) % g!.length]);
    }
    return out;
  }

  /** Opciones del mismo tipo que el equipo (para «Otra opción»). */
  protected opciones(e: Equipo): Equipo[] {
    if (!this.esEspacio() && !deDropi(e)) return [];
    const base = this.esEspacio() ? equiposDeEspacio(this.activoId(), this.catalogo()) : accesoriosDe(this.activoId(), this.gps(), this.catalogo());
    return base.filter((x) => (this.esEspacio() || deDropi(x)) && x.categoria === e.categoria);
  }

  /** Muestra la siguiente opción del tipo; si la actual estaba elegida, la cambia por la nueva en el escudo. */
  protected otraOpcion(e: Equipo): void {
    const ops = this.opciones(e);
    if (ops.length < 2) return;
    const a = this.activoId();
    const sig = ops[(ops.findIndex((x) => x.slug === e.slug) + 1) % ops.length];
    const estaba = this.estaElegido(e);
    if (estaba) this.elegir(e);
    this.variante.update((v) => ({ ...v, [a + ':' + e.categoria]: ops.indexOf(sig) }));
    if (estaba) this.elegir(sig);
    this.fichaDe.set(sig);
  }

  /** Equipos del panel debajo del GPS (el GPS va en su propio selector). */
  protected readonly equiposLista = computed(() => this.tarjetas().filter((t) => !t.gps));

  /** La ficha muestra el último equipo tocado o, al llegar, el primero del lienzo. */
  protected readonly ficha = computed(() => this.fichaDe() ?? this.tarjetas()[0]?.equipo ?? null);
  /** La vista previa del visor como lista de uno: al cambiar de equipo, el anterior sale y el nuevo entra. */
  protected readonly previa = computed(() => (this.ficha() ? [this.ficha()!] : []));
  protected readonly seleccionados = computed<Equipo[]>(() => {
    const ids = this.sel()[this.activoId()] ?? [];
    return ids.map((s): Equipo | undefined => this.catalogo().find((p) => p.slug === s)).filter((e): e is Equipo => !!e);
  });
  protected readonly totalKitActual = computed(() => this.seleccionados().reduce((t, e) => t + e.precio, 0) * this.cantidad());
  protected readonly totalKits = computed(() => this.kits().reduce((t, k) => t + this.subtotal(k), 0));
  /** Total de todo el pedido: los escudos guardados más el que se está creando (si se edita uno, cuenta una vez). */
  protected readonly totalPedido = computed(
    () => this.kits().filter((k) => k.id !== this.editando()).reduce((t, k) => t + this.subtotal(k), 0) + this.totalKitActual(),
  );
  /** Lo que necesita el equipo de la ficha para funcionar. */
  protected readonly requisitosFicha = computed(() => {
    const e = this.ficha();
    return e ? requisitosDe(e, this.catalogo()) : [];
  });

  private readonly cerrar = viewChild<ElementRef<HTMLButtonElement>>('cerrar');

  constructor() {
    // El detalle se abre con el foco en «Cerrar» (teclado y lector de pantalla saben dónde están).
    effect(() => this.cerrar()?.nativeElement.focus());
    effect(() => {
      const a = this.activo();
      if (a && ACTIVOS.some((x) => x.id === a)) untracked(() => this.activoId.set(a as ActivoId));
    });
    effect(() => {
      const slug = this.equipo()?.toLowerCase();
      const t = this.tarjetas().find((x) => x.equipo.slug === slug);
      if (!slug || !t || this.equipoAplicado) return;
      this.equipoAplicado = true;
      if (!t.seleccionado) untracked(() => this.elegir(t.equipo));
    });
    effect(() => {
      const k = this.kits();
      if (!this.browser) return;
      try {
        localStorage.setItem(KITS_KEY, JSON.stringify(k));
      } catch {}
    });
  }

  private leerKits(): Kit[] {
    if (!this.browser) return [];
    try {
      const l = JSON.parse(localStorage.getItem(KITS_KEY) ?? '[]');
      return Array.isArray(l) ? l.filter((k) => k && Array.isArray(k.equipos) && k.cantidad > 0) : [];
    } catch {
      return [];
    }
  }

  protected readonly nombreEquipo = (e: Equipo) => nombreVisible(e.nombre);
  protected readonly nombreVisible = nombreVisible;

  protected subtotal(k: Kit): number {
    return k.equipos.reduce((t, e) => t + e.precio, 0) * k.cantidad;
  }

  /** «Uno por cada …»: con la palabra que se cuenta, no el nombre del escenario («Uno por cada flotas»). */
  protected unidad(id: ActivoId): string {
    return UNIDAD[id] ?? this.nombreActivo(id).toLowerCase();
  }

  protected nombreActivo(id: ActivoId): string {
    return ACTIVOS.find((a) => a.id === id)?.nombre ?? id;
  }

  protected iconoActivo(id: ActivoId): string {
    return ACTIVOS.find((a) => a.id === id)?.icono ?? 'devices';
  }

  protected ir(p: 1 | 2): void {
    // Q-KIT-01: «Revisar mis kits» con equipos marcados guardaba solo los kits anteriores; el resumen y el carrito
    // perdían el kit en curso sin aviso y el total bajaba (.442.134 → .067). Ir al resumen lo guarda primero.
    if (p === 2 && this.seleccionados().length) this.guardarKit();
    if (p === 1 && this.agregadoCarrito()) { this.agregadoCarrito.set(false); this.enviado.set(null); }
    this.paso.set(p);
  }

  protected elegirActivo(id: ActivoId): void {
    this.activoId.set(id);
    this.cantidad.set(1);
    this.fichaDe.set(null);
    this.editando.set(null);
    if (!this.embebido()) this.router.navigate([], { queryParams: { activo: id }, replaceUrl: true });
  }

  /** Tocar un equipo lo elige o lo quita y lo muestra en la ficha. Un accesorio necesita su GPS: lo elige también. */
  protected elegir(e: Equipo): void {
    const a = this.activoId();
    const gps = this.gps();
    this.fichaDe.set(e);
    this.sel.update((s) => {
      let l = s[a] ?? [];
      if (l.includes(e.slug)) {
        // Lo que otro equipo elegido necesita para funcionar no se quita solo.
        const duenio = l
          .map((x) => this.catalogo().find((p) => p.slug === x))
          .find((x) => x && x.slug !== e.slug && requisitosDe(x, this.catalogo()).some((r) => r.slug === e.slug));
        if (duenio) {
          this.avisar(e.nombre + ' es necesario para que funcione el ' + duenio.nombre + '.');
          return s;
        }
        l = l.filter((x) => x !== e.slug);
        if (e.categoria === 'GPS') l = l.filter((x) => this.catalogo().find((p) => p.slug === x)?.categoria !== 'ACCESORIO');
        l = this.podar(l);
      } else {
        const req = requisitosDe(e, this.catalogo()).filter((r) => !l.includes(r.slug));
        l = [...l, e.slug, ...req.map((r) => r.slug)];
        if (req.length) this.avisar('Incluimos ' + req.map((r) => r.nombre).join(' y ') + ': el ' + e.nombre + ' lo necesita para funcionar.');
        // Solo los accesorios que se conectan al rastreador lo traen; lo que funciona solo (alarma, cámara…) no.
        if (!this.esEspacio() && !funcionaCon(e, undefined) && gps && !l.includes(gps.slug)) {
          l = [gps.slug, ...l, ...requisitosDe(gps, this.catalogo()).map((r) => r.slug).filter((x) => !l.includes(x))];
          this.avisar('Incluimos el ' + gps.nombre + ' (' + new CopPipe().transform(gps.precio) + '): el ' + e.nombre + ' se conecta a él y no funciona sin un GPS.');
        }
      }
      return { ...s, [a]: l };
    });
  }

  private avisar(texto: string): void {
    this.avisoGps.set(texto);
    setTimeout(() => this.avisoGps.set(''), 6000);
  }

  /** Quita los complementos (fuentes, memorias…) que ya ningún equipo elegido necesita. */
  private podar(l: string[]): string[] {
    const cat = this.catalogo();
    const necesarios = new Set(l.flatMap((x) => cat.find((p) => p.slug === x)?.requiere ?? []));
    return l.filter((x) => cat.find((p) => p.slug === x)?.categoria !== 'COMPLEMENTO' || necesarios.has(x));
  }

  /** Abre el detalle del equipo dentro del panel (hoja en celular), sin salir del configurador. */
  protected verFicha(e: Equipo): void {
    this.fichaDe.set(e);
    this.hoja.set(true);
  }

  /**
   * Elegir un GPS lo pone en el kit. Tocar el que ya está, lo quita. Cambiar a otro reemplaza el anterior y quita
   * los accesorios que no funcionan con el nuevo.
   */
  protected elegirGps(g: Equipo): void {
    const a = this.activoId();
    const antes = this.gps();
    this.fichaDe.set(g);
    if (antes?.slug === g.slug) {
      this.elegir(g);
      return;
    }
    const estaba = !!antes && this.estaElegido(antes);
    this.gpsIdx.update((m) => ({ ...m, [a]: this.gpsLista().findIndex((x) => x.slug === g.slug) }));
    if (!estaba) {
      this.elegir(g);
      return;
    }
    this.sel.update((s) => {
      const l = (s[a] ?? []).map((x) => (x === antes!.slug ? g.slug : x)).filter((x) => {
        const p = this.catalogo().find((q) => q.slug === x);
        return !p || p.categoria !== 'ACCESORIO' || funcionaCon(p, g);
      });
      return { ...s, [a]: l };
    });
  }

  /** Compatibilidad que muestra el detalle: con el GPS del kit, por sí solo o qué le falta. */
  protected compatibilidad(e: Equipo): string {
    if (this.esEspacio()) return '';
    if (e.categoria === 'GPS') return 'Es la base del kit: los accesorios se conectan a él.';
    if (funcionaCon(e, undefined)) return 'Funciona solo, no necesita GPS.';
    const g = this.gps();
    return g && funcionaCon(e, g) ? 'Compatible con tu ' + nombreVisible(g.nombre) + '.' : 'Necesita un GPS compatible: lo agregamos al elegirlo.';
  }

  /** «Agregar al kit» del detalle: un GPS se elige con su propia regla (reemplaza al anterior). */
  protected alternarDesdeFicha(e: Equipo): void {
    if (e.categoria === 'GPS' && !this.esEspacio()) this.elegirGps(e);
    else this.elegir(e);
    this.hoja.set(false);
  }

  protected estaElegido(e: Equipo): boolean {
    return (this.sel()[this.activoId()] ?? []).includes(e.slug);
  }

  protected quitarSeleccion(): void {
    this.sel.update((s) => ({ ...s, [this.activoId()]: [] }));
    this.cantidad.set(1);
    this.editando.set(null);
  }

  protected cambiarCantidad(delta: number): void {
    this.cantidad.update((k) => Math.min(99, Math.max(1, k + delta)));
  }

  /** Guarda el kit en curso (o actualiza el que se está editando) y deja el lienzo listo para otro. */
  protected guardarKit(): void {
    const kit: Kit = { id: this.editando() ?? Date.now(), activo: this.activoId(), equipos: this.seleccionados(), cantidad: this.cantidad() };
    this.kits.update((l) => (this.editando() ? l.map((x) => (x.id === kit.id ? kit : x)) : [...l, kit]));
    this.quitarSeleccion();
    this.agregadoCarrito.set(false);
    this.enviado.set(null);
  }

  /** Abre un kit guardado en el lienzo: su activo, su GPS y sus equipos elegidos. */
  protected abrirKit(k: Kit): void {
    this.activoId.set(k.activo);
    const slugs = k.equipos.map((e) => e.slug);
    const i = this.gpsLista().findIndex((g) => slugs.includes(g.slug));
    if (i >= 0) this.gpsIdx.update((g) => ({ ...g, [k.activo]: i }));
    this.sel.update((s) => ({ ...s, [k.activo]: slugs }));
    this.cantidad.set(k.cantidad);
    this.fichaDe.set(k.equipos[0] ?? null);
    this.editando.set(k.id);
    this.paso.set(1);
  }

  protected quitarKit(k: Kit): void {
    this.kits.update((l) => l.filter((x) => x.id !== k.id));
    if (this.editando() === k.id) this.quitarSeleccion();
  }

  protected cambiarCantidadKit(k: Kit, delta: number): void {
    this.kits.update((l) => l.map((x) => (x.id === k.id ? { ...x, cantidad: Math.min(99, Math.max(1, x.cantidad + delta)) } : x)));
  }

  /** Hay algo que llevar al carrito: el kit en curso o alguno guardado. */
  protected readonly hayAlgo = computed(() => this.seleccionados().length > 0 || this.kits().length > 0);
  /** Catálogo aún sin llegar (y sin error): la lista dice «Cargando», no «no hay equipos». */
  protected readonly cargandoCatalogo = computed(() => !this.catalogo().length && !this.tienda.catalogoCaido());

  /**
   * Lienzo → carrito en un paso: van los kits guardados y el que está en curso, es decir, exactamente lo que suma
   * «Total de tu pedido». Antes solo iba el kit en curso y los guardados se quedaban atrás aunque el total los
   * incluía: el carrito no coincidía con el número que el cliente había visto (IOT-KIT-01).
   */
  protected agregarKitAlCarrito(): void {
    const guardados = this.kits().filter((x) => x.id !== this.editando());
    const actual: Kit[] = this.seleccionados().length
      ? [{ id: Date.now(), activo: this.activoId(), equipos: this.seleccionados(), cantidad: this.cantidad() }]
      : [];
    this.enviar([...guardados, ...actual]);
    this.kits.set([]);
    this.quitarSeleccion();
    this.ir(2);
  }

  /** Resumen → carrito (precios del feed del CRM). */
  protected agregarAlCarrito(): void {
    this.enviar(this.kits());
    this.kits.set([]);
  }

  private enviar(kits: Kit[]): void {
    for (const k of kits) {
      for (const e of k.equipos) {
        this.cart.add({ slug: e.slug, nombre: e.nombre, precio: e.precio, imagen: e.imagen, detalle: `Kit ${this.nombreActivo(k.activo)}` }, k.cantidad);
      }
    }
    this.enviado.set(kits);
    this.agregadoCarrito.set(true);
  }
}
