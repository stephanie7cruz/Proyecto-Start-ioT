import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Tienda } from './tienda';

describe('Tienda', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );

  it('si la API falla muestra el error y Reintentar (no una tienda vacía), y al reintentar carga los productos', async () => {
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(Tienda);
    f.detectChanges();
    const url = `${environment.apiUrl}/api/tienda/productos`;

    http.expectOne(url).flush('caída', { status: 502, statusText: 'Bad Gateway' });
    await f.whenStable();
    f.detectChanges();
    const texto = () => (f.nativeElement as HTMLElement).textContent ?? '';
    expect(texto()).toContain('No pudimos cargar la tienda');
    expect(texto()).not.toContain('Sin resultados');

    const reintentar = [...(f.nativeElement as HTMLElement).querySelectorAll('button')].find((b) => b.textContent?.includes('Reintentar'))!;
    reintentar.click();
    http.expectOne(url).flush([
      { id: 1, slug: 'strt3', nombre: 'GPS VT08F', descripcion: '', categoria: 'GPS', activos: 'carro', precio: 153051, imagen: '', specs: '', compatibles: '' },
    ]);
    await f.whenStable();
    f.detectChanges();
    expect(texto()).not.toContain('No pudimos cargar la tienda');
    expect(texto()).toContain('1 producto(s)');
    http.verify();
  });
});
