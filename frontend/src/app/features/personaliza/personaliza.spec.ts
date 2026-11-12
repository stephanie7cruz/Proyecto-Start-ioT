import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { Personaliza } from './personaliza';

describe('Personaliza (experiencia legacy)', () => {
  function crear() {
    TestBed.configureTestingModule({
      imports: [Personaliza],
      providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const f = TestBed.createComponent(Personaliza);
    f.componentRef.setInput('activo', 'carro');
    f.detectChanges();
    return f;
  }
  const boton = (el: HTMLElement, label: string) => el.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;

  it('carro: muestra el VT08F con sus accesorios; elegir el SOS elige también su GPS y suma el plan', async () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    expect(boton(el, 'Elegir GPS VT08F')).withContext('GPS inicial').toBeTruthy();
    expect(boton(el, 'Elegir BOTÓN SOS')).toBeTruthy();

    boton(el, 'Elegir BOTÓN SOS').click();
    f.detectChanges();
    await f.whenStable();
    expect(boton(el, 'Quitar GPS VT08F')).withContext('el accesorio necesita su GPS').toBeTruthy();
    // 153.051 + 7.997 + plan Start 20.000 × 3 meses
    expect(el.textContent).toContain('221.048');

    boton(el, 'Un kit más').click();
    f.detectChanges();
    expect(el.textContent).toContain('442.096');
  });

  it('agregar al carrito lleva los equipos y el plan, y reinicia la selección', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    const cart = TestBed.inject(CartService);
    cart.clear();
    boton(el, 'Elegir GPS VT08F').click();
    f.detectChanges();
    el.querySelectorAll<HTMLButtonElement>('section[aria-label="Tu kit"] button').forEach((b) => {
      if (b.textContent?.includes('Agregar al carrito')) b.click();
    });
    f.detectChanges();
    expect(cart.list().map((i) => i.slug)).toEqual(['strt3', 'plan-start-carro-3']);
    expect(el.textContent).toContain('¡Excelente elección!');
    expect(boton(el, 'Elegir GPS VT08F')).toBeTruthy();
    cart.clear();
  });
});
