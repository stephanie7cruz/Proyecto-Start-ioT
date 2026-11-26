import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TiendaService } from '../../core/services/tienda.service';
import { CATALOGO_LOCAL } from '../../../testing/catalogo-prueba';
import { Manual, Manuales } from './manuales';

describe('Manuales ligados al producto', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        // El catálogo publicado: si un producto no está aquí, su manual no existe.
        { provide: TiendaService, useValue: { productos$: of(CATALOGO_LOCAL.filter((p) => p.slug !== 'strt204')) } },
      ],
    }),
  );

  it('el buscador encuentra sin tildes y por tipo', () => {
    const f = TestBed.createComponent(Manuales);
    f.detectChanges();
    const input: HTMLInputElement = f.nativeElement.querySelector('input[type=search]');
    input.value = 'camara';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    const nombres = [...f.nativeElement.querySelectorAll('ul a')].map((a: Element) => a.textContent ?? '');
    expect(nombres.some((n) => n.includes('Cámara WIFI interior'))).toBeTrue();
    expect(nombres.some((n) => n.includes('CÁMARA WIFI EXTERIOR'))).withContext('despublicada: sin manual').toBeFalse();
  });

  it('el manual de un producto lista lo que necesita; uno despublicado ya no está disponible', () => {
    const f = TestBed.createComponent(Manual);
    f.componentRef.setInput('slug', 'strt201');
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Teleportero WIFI pantalla 7"');
    expect(f.nativeElement.textContent).toContain('Fuente de poder 12 V 2 A');

    const g = TestBed.createComponent(Manual);
    g.componentRef.setInput('slug', 'strt204');
    g.detectChanges();
    expect(g.nativeElement.textContent).toContain('Este manual ya no está disponible');
  });
});
