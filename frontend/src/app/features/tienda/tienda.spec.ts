import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { desdeFeed } from '../../core/services/tienda.service';
import { Tienda } from './tienda';

describe('Tienda', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );

  it('si el feed del CRM falla muestra el error y Reintentar (sin productos de respaldo), y al reintentar carga el feed', async () => {
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(Tienda);
    f.detectChanges();
    // Única fuente: el feed público del CRM (?action=productos).
    const feed = (r: { params: { get(k: string): string | null } }) => r.params.get('action') === 'productos';

    http.expectOne(feed).flush('caída', { status: 502, statusText: 'Bad Gateway' });
    await f.whenStable();
    f.detectChanges();
    const texto = () => (f.nativeElement as HTMLElement).textContent ?? '';
    expect(texto()).toContain('No pudimos cargar la tienda');
    expect(texto()).not.toContain('Sin resultados');

    const reintentar = [...(f.nativeElement as HTMLElement).querySelectorAll('button')].find((b) => b.textContent?.includes('Reintentar'))!;
    reintentar.click();
    http.expectOne(feed).flush({
      success: true,
      data: [
        { id: 'PRD-SIOT-STRT2', origen: 'START IOT', sku: 'X', nombre: 'VT08F + RELAY + PROTRACK 365', categoria: 'GPS', precio: 153051.4, disponibilidad: 'BAJO PEDIDO', stock: null, imagen: 'productos2_Images/a.png' },
      ],
    });
    await f.whenStable();
    f.detectChanges();
    expect(texto()).not.toContain('No pudimos cargar la tienda');
    expect(texto()).toContain('1 producto(s)');
    // Sin stock propio: la tarjeta dice «Bajo pedido» y el precio es el del feed, redondeado al peso.
    expect(texto()).toContain('Bajo pedido');
    expect(texto()).toMatch(/153\.051/);
    http.verify();
  });

  it('desdeFeed agrupa las categorías libres del CRM, redondea el precio y no usa imágenes que no cargan', () => {
    const base = { origen: 'START IOT', disponibilidad: 'BAJO PEDIDO', stock: null };
    const e = desdeFeed({ ...base, id: 'PRD-SIOT-STRT77', nombre: 'ELECTROIMÁN DE 600 LBS', categoria: 'COMBO ELECTROIMÁN', precio: 95000.4, imagen: 'productos2_Images/x.png' });
    expect(e.slug).toBe('prd-siot-strt77');
    expect(e.categoria).toBe('ACCESO');
    expect(e.precio).toBe(95000);
    expect(e.imagen).toBe('/categorias/cerradura.svg');
    expect(e.bajoPedido).toBeTrue();
    expect(desdeFeed({ ...base, id: 'A', nombre: 'TAG PROXIMIDAD TF100A', categoria: 'ACCESORIO', precio: 1 }).categoria).toBe('ACCESO');
    expect(desdeFeed({ ...base, id: 'B', nombre: 'COLLAR EV 201M PARA MASCOTAS', categoria: 'COMBO MASCOTA', precio: 1 }).activos).toEqual(['mascotas']);
    expect(desdeFeed({ ...base, id: 'C', nombre: 'X', categoria: 'SIMCARD', precio: 1 }).categoria).toBe('PLATAFORMA');
    const drive = desdeFeed({ ...base, id: 'D', nombre: 'X', categoria: 'CÁMARAS', precio: 1, imagen: 'https://drive.google.com/uc?export=view&id=' });
    expect(drive.imagen).toBe('/categorias/camara.svg');
  });
});
