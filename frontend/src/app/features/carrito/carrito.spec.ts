import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { TiendaService } from '../../core/services/tienda.service';
import { Carrito } from './carrito';

/** Decisión de Cristian (2026-12-21): con existencias informadas no se pide más de lo que hay; bajo pedido sí. */
describe('Carrito: existencias', () => {
  beforeEach(() => {
    localStorage.removeItem('siot-carrito-v1');
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });
  afterEach(() => localStorage.removeItem('siot-carrito-v1'));

  it('bloquea mientras carga o falla, conserva al fallar y retira al confirmar cero unidades', () => {
    const cart = TestBed.inject(CartService);
    cart.add({ slug: 'gps', nombre: 'GPS', precio: 100000, imagen: '' });
    const f = TestBed.createComponent(Carrito);
    const enlace = () => {
      f.detectChanges();
      return f.nativeElement.querySelector('a[href*="wa.me"], a[href*="whatsapp"]');
    };
    const feed = () => TestBed.inject(HttpTestingController).expectOne(r => r.params.get('action') === 'productos');
    expect(enlace()).toBeNull();
    feed().flush(null, { status: 503, statusText: 'Unavailable' });
    expect(enlace()).toBeNull();
    expect(cart.count()).toBe(1);
    const tienda = TestBed.inject(TiendaService);
    tienda.recargar();
    const producto = { id: 'gps', nombre: 'GPS', categoria: 'GPS', precio: 100000, stock: 1 };
    feed().flush({ success: true, data: [producto] });
    expect(enlace()).not.toBeNull();
    tienda.recargar();
    expect(enlace()).toBeNull();
    feed().flush({ success: true, data: [{ ...producto, stock: 0 }] });
    expect(cart.count()).toBe(0);
    expect(enlace()).toBeNull();
  });

  async function montar(cantidadConStock: number) {
    const cart = TestBed.inject(CartService);
    cart.add({ slug: 'PRD-5', nombre: 'GPS cinco', precio: 1000, imagen: '' }, cantidadConStock);
    cart.add({ slug: 'PRD-BP', nombre: 'GPS bajo pedido', precio: 1000, imagen: '' }, 40);
    const f = TestBed.createComponent(Carrito);
    f.detectChanges();
    TestBed.inject(HttpTestingController)
      .match((r) => r.params.get('action') === 'productos')
      .forEach((r) =>
        r.flush({
          success: true,
          data: [
            { id: 'PRD-5', nombre: 'GPS cinco', categoria: 'GPS', precio: 1000, disponibilidad: 'BAJO', stock: 5 },
            { id: 'PRD-BP', nombre: 'GPS bajo pedido', categoria: 'GPS', precio: 1000, disponibilidad: 'BAJO PEDIDO', stock: null },
          ],
        }),
      );
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { el, texto: el.textContent ?? '', whatsapp: el.querySelector('a[href*="wa.me"], a[href*="whatsapp"]') };
  }

  it('si piden más de las unidades disponibles, dice cuántas quedan y no deja pedir', async () => {
    const { texto, whatsapp, el } = await montar(6);
    expect(texto).toContain('Solo quedan 5 unidades de GPS cinco');
    expect(whatsapp).withContext('sin enlace de pedido').toBeNull();
    expect(el.querySelector('[aria-label="Uno más de GPS cinco"]')?.hasAttribute('disabled')).toBeTrue();
  });

  it('dentro de las existencias, y bajo pedido sin límite, se puede pedir', async () => {
    const { texto, whatsapp } = await montar(5);
    expect(texto).not.toContain('Solo quedan');
    expect(whatsapp).not.toBeNull();
    expect(whatsapp?.textContent).toContain('Cotizar por WhatsApp');
    expect(decodeURIComponent(whatsapp?.getAttribute('href') ?? '')).toContain('quiero cotizar');
  });
});
