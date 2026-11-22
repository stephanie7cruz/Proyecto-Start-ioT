import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartService } from '../../core/cart/cart.service';
import { Personaliza } from './personaliza';

describe('Personaliza (docs/DISENO_FRONT.md §4.5)', () => {
  function crear() {
    localStorage.removeItem('siot-kits-v1');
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
  const porTexto = (el: HTMLElement, texto: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(texto))!;

  it('paso 1: piezas del VT08F; elegir el SOS elige su GPS; la barra suma el kit × cantidad', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    expect(boton(el, 'Elegir GPS VT08F')).toBeTruthy();
    boton(el, 'Elegir BOTÓN SOS').click();
    f.detectChanges();
    expect(boton(el, 'Quitar GPS VT08F')).withContext('el accesorio necesita su GPS').toBeTruthy();
    expect(el.textContent).toContain('161.048'); // 153.051 + 7.997
    boton(el, 'Un kit más').click();
    f.detectChanges();
    expect(el.textContent).toContain('322.096');
  });

  it('flujo completo: guardar kit → abrirlo en el lienzo → resumen → carrito, solo hardware', () => {
    const f = crear();
    const el: HTMLElement = f.nativeElement;
    const cart = TestBed.inject(CartService);
    cart.clear();
    boton(el, 'Elegir BOTÓN SOS').click();
    f.detectChanges();
    expect(el.querySelector('aside h2')?.textContent).withContext('la ficha muestra el último equipo tocado').toContain('BOTÓN SOS');
    porTexto(el, 'Guardar kit').click();
    f.detectChanges();
    expect(el.textContent).toContain('Mis kits (1)');
    expect(boton(el, 'Elegir GPS VT08F')).withContext('el lienzo queda listo para otro kit').toBeTruthy();

    boton(el, 'Ver en el lienzo el kit de Carro').click();
    f.detectChanges();
    expect(boton(el, 'Quitar BOTÓN SOS')).withContext('el kit abierto se ve en el lienzo').toBeTruthy();
    expect(el.textContent).toContain('Actualizar kit');

    porTexto(el, 'Ver resumen').click();
    f.detectChanges();
    expect(el.textContent).toContain('161.048');
    expect(el.textContent).not.toContain('Plan');

    porTexto(el, 'Agregar al carrito').click();
    f.detectChanges();
    expect(cart.list().map((i) => i.slug)).toEqual(['strt3', 'strt8']);
    expect(el.textContent).toContain('Tu compra incluye los manuales de uso');
    cart.clear();
  });
});
