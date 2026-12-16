import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CartService } from '../../core/cart/cart.service';
import { TiendaService } from '../../core/services/tienda.service';
import { CATALOGO_LOCAL } from '../../../testing/catalogo-prueba';
import { Personaliza } from './personaliza';

describe('Personaliza (docs/DISENO_FRONT.md §4.5)', () => {
  function crear() {
    localStorage.removeItem('siot-kits-v1');
    TestBed.configureTestingModule({
      imports: [Personaliza],
      providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        // Catálogo de prueba: en la app real viene de la API.
        { provide: TiendaService, useValue: { productos$: of(CATALOGO_LOCAL), catalogoCaido: signal(false), recargar: () => undefined, guardarKit: () => of({ codigo: 'KIT-PRUEBA' }) } }],
    });
    const f = TestBed.createComponent(Personaliza);
    f.componentRef.setInput('activo', 'carro');
    f.detectChanges();
    return f;
  }
  const boton = (el: HTMLElement, label: string) => el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const porTexto = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(texto))!;

  it('elegir el SOS elige su GPS y el ramal que el GPS necesita; el total suma el escudo × cantidad', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    expect(boton(el, 'Elegir GPS VT08F')).toBeTruthy();
    boton(el, 'Elegir BOTÓN SOS').click();
    f.detectChanges();
    expect(boton(el, 'Quitar GPS VT08F')).withContext('el accesorio necesita su GPS').toBeTruthy();
    expect(el.textContent).toContain('180.248'); // 153.051 + 7.997 + ramal 19.200 (el GPS lo necesita)
    boton(el, 'Uno más').click();
    f.detectChanges();
    expect(el.textContent).toContain('360.496');
  });

  it('flujo completo: guardar escudo → abrirlo en el visor → revisar → carrito, solo hardware', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    const cart = TestBed.inject(CartService);
    cart.clear();
    boton(el, 'Elegir BOTÓN SOS').click();
    f.detectChanges();
    boton(el, 'Ver detalles de Botón SOS').click();
    f.detectChanges();
    expect(el.querySelector('[role="dialog"] h2')?.textContent).withContext('los detalles muestran el equipo (nombre en formato de oración)').toContain('Botón SOS');
    boton(el, 'Cerrar ficha').click();
    f.detectChanges();
    expect(el.textContent).withContext('el GPS trae su ramal (nombre legible en la lista)').toContain('Ramal conexión');
    porTexto(el, 'Guardar kit y armar otro').click();
    f.detectChanges();
    expect(el.textContent).toContain('Mis kits guardados (1)');
    expect(boton(el, 'Elegir GPS VT08F')).withContext('el lienzo queda listo para otro kit').toBeTruthy();

    boton(el, 'Editar el kit de Carro').click();
    f.detectChanges();
    expect(boton(el, 'Quitar BOTÓN SOS')).withContext('el escudo abierto se ve en el visor').toBeTruthy();
    expect(el.textContent).toContain('Actualizar este kit');

    porTexto(el, 'Revisar mis kits').click();
    f.detectChanges();
    expect(el.textContent).toContain('180.248');
    expect(el.textContent).not.toContain('Plan');

    porTexto(el, 'Agregar al carrito').click();
    f.detectChanges();
    expect(cart.list().map((i) => i.slug)).toEqual(['strt3', 'strt8', 'strt10']);
    expect(el.textContent).toContain('Tu compra incluye los manuales de uso');
    cart.clear();
  });

  it('«Agregar al carrito» lleva el escudo en curso directo al carrito (un paso) y deja armar otro', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    const cart = TestBed.inject(CartService);
    cart.clear();
    boton(el, 'Elegir BOTÓN SOS').click();
    f.detectChanges();
    expect(el.textContent).withContext('el GPS que agrega solo se explica con su precio').toMatch(/Incluimos el .+\$.+no funciona sin un GPS/);
    porTexto(el, 'Agregar al carrito').click();
    f.detectChanges();
    expect(cart.list().map((i) => i.slug)).toEqual(['strt3', 'strt8', 'strt10']);
    expect(el.textContent).toContain('Kits agregados al carrito');
    porTexto(el, 'Armar otro kit').click();
    f.detectChanges();
    expect(boton(el, 'Elegir BOTÓN SOS')).withContext('vuelve al lienzo vacío').toBeTruthy();
    cart.clear();
  });

  it('la lista de equipos se ve sin esperar el 3D y «Agregar al carrito» lleva todo lo que suma el total', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    const cart = TestBed.inject(CartService);
    cart.clear();
    expect(el.querySelector('ul[aria-label="Lista de equipos"]')?.children.length).withContext('lista siempre visible').toBeGreaterThan(0);
    expect(el.textContent).toContain('Bajo pedido');
    boton(el, 'Elegir BOTÓN SOS').click();
    f.detectChanges();
    porTexto(el, 'Guardar kit y armar otro').click();
    f.detectChanges();
    boton(el, 'Elegir GPS VT08F').click();
    f.detectChanges();
    const total = el.querySelector('aside[aria-label="Tu pedido"] p.tnum')?.textContent;
    expect(total).withContext('guardado 180.248 + en curso').not.toContain('180.248');
    porTexto(el, 'Agregar al carrito').click();
    f.detectChanges();
    expect(cart.list().map((i) => i.slug)).toEqual(['strt3', 'strt8', 'strt10']);
    expect(cart.list().find((i) => i.slug === 'strt3')?.cantidad).withContext('el GPS del kit guardado y el del kit en curso').toBe(2);
    cart.clear();
  });

  it('Q-KIT-01: guardar un kit, marcar otro y «Revisar mis kits» conserva los dos; el carrito suma lo mismo que el paso 1', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    const cart = TestBed.inject(CartService);
    cart.clear();
    const totalPedido = () => el.querySelector('aside[aria-label="Tu pedido"] p.tnum')?.textContent?.trim();
    boton(el, 'Elegir BOTÓN SOS').click();
    f.detectChanges();
    porTexto(el, 'Guardar kit y armar otro').click();
    f.detectChanges();
    boton(el, 'Elegir GPS VT08F').click();
    f.detectChanges();
    const paso1 = totalPedido();
    porTexto(el, 'Revisar mis kits').click();
    f.detectChanges();
    expect(el.textContent).withContext('el resumen muestra el mismo total del paso 1').toContain(paso1!);
    porTexto(el, 'Agregar al carrito').click();
    f.detectChanges();
    expect(el.textContent).toContain(paso1!);
    const enCarrito = cart.total().toLocaleString('es-CO');
    expect(paso1).withContext('el carrito recibe lo que se vio en el paso 1').toContain(enCarrito);
    cart.clear();
  });

  it('textos: singular y plural de accesorios, «Uno por cada vehículo de la flota» y escenarios sin equipos ocultos', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    expect(el.textContent).not.toContain('accesorio(s)');
    const escenarios = [...el.querySelectorAll('[role="radiogroup"] [role="radio"]')].map((b) => b.textContent?.trim());
    // El catálogo de prueba trae equipos para todos: aquí no se oculta ninguno. Con el feed real (Mascotas en 0) lo
    // verifica Playwright (IOT_KIT_01_REPORT.md).
    expect(escenarios.length).toBe(11);
    f.componentRef.setInput('activo', 'flotas');
    f.detectChanges();
    expect(el.textContent).toContain('Uno por cada vehículo de la flota');
  });

  it('IOT-KIT-02: el vehículo no gira solo; lo gira quien lo arrastra', () => {
    const f = crear();
    const visor = (f.nativeElement as HTMLElement).querySelector('model-viewer')!;
    expect(visor).withContext('carro usa el visor 3D').toBeTruthy();
    expect(visor.hasAttribute('auto-rotate')).withContext('sin auto-rotate (Cristian, 15 dic 2026)').toBeFalse();
    expect(visor.hasAttribute('rotation-per-second')).toBeFalse();
    expect(visor.hasAttribute('camera-controls')).withContext('se gira arrastrando').toBeTrue();
  });

  it('IOT-KIT-02: el GPS se elige en tarjetas visibles con foto y precio; elegir otro reemplaza al anterior', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    const gps = [...el.querySelectorAll<HTMLButtonElement>('section[aria-labelledby="gps-titulo"] button')];
    expect(gps.length).withContext('todos los GPS del carro a la vista, no un «Otro GPS» escondido').toBeGreaterThan(1);
    expect(gps.every((b) => b.querySelector('img') && /\$/.test(b.textContent ?? ''))).withContext('cada uno con foto y precio').toBeTrue();
    boton(el, 'Elegir GPS VT08F').click();
    f.detectChanges();
    boton(el, 'Elegir GPS CIGARRETE').click();
    f.detectChanges();
    expect(boton(el, 'Quitar GPS CIGARRETE')).toBeTruthy();
    expect(boton(el, 'Elegir GPS VT08F')).withContext('un solo GPS por kit').toBeTruthy();
  });

  it('IOT-KIT-02: tocar un equipo abre su detalle dentro del panel y lo resalta en la vista previa', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    boton(el, 'Ver detalles de Botón SOS').click();
    f.detectChanges();
    const detalle = el.querySelector('aside[aria-label="Tu pedido"] [role="dialog"]');
    expect(detalle).withContext('el detalle vive en el panel, no en otra página').toBeTruthy();
    expect(detalle!.querySelector('img')).withContext('foto grande').toBeTruthy();
    expect(detalle!.textContent).toMatch(/GPS/); // compatibilidad con el GPS
    expect(boton(el, 'Vista previa de Botón SOS')).withContext('la vista previa del visor muestra el mismo equipo').toBeTruthy();
    porTexto(detalle as HTMLElement, 'Agregar al kit').click();
    f.detectChanges();
    expect(boton(el, 'Quitar BOTÓN SOS')).toBeTruthy();
  });

  it('IOT-KIT-02 (QE obs. 2): la etiqueta del equipo activo no vive dentro de un punto del visor', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    // model-viewer apila cada punto por su distancia a la cámara: dentro de uno, la etiqueta quedaba cruzada por otro.
    expect(el.querySelector('model-viewer .etiqueta')).toBeNull();
    expect(el.textContent).toMatch(/Agrega accesorios \(\d+\)|Elige tus equipos \(\d+\)/);
  });
});
