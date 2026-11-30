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
    expect(el.querySelector('aside[aria-label="Tu pedido"] h2')?.textContent).withContext('la ficha muestra el último equipo tocado (nombre en formato de oración)').toContain('Botón SOS');
    expect(el.textContent).withContext('el GPS trae su ramal').toContain('RAMAL CONEXIÓN');
    porTexto(el, 'Guardar escudo y armar otro').click();
    f.detectChanges();
    expect(el.textContent).toContain('Mis escudos (1)');
    expect(boton(el, 'Elegir GPS VT08F')).withContext('el lienzo queda listo para otro kit').toBeTruthy();

    boton(el, 'Ver en el visor el escudo de Carro').click();
    f.detectChanges();
    expect(boton(el, 'Quitar BOTÓN SOS')).withContext('el escudo abierto se ve en el visor').toBeTruthy();
    expect(el.textContent).toContain('Actualizar escudo');

    porTexto(el, 'Revisar y pagar').click();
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
    expect(el.textContent).toContain('Escudos agregados al carrito');
    porTexto(el, 'Armar otro escudo').click();
    f.detectChanges();
    expect(boton(el, 'Elegir BOTÓN SOS')).withContext('vuelve al lienzo vacío').toBeTruthy();
    cart.clear();
  });
});
