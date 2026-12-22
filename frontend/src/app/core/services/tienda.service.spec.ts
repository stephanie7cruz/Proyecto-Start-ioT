import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PLATFORM_ID, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CACHE_REVALIDAR_MS, CACHE_TTL_MS, Producto, ProductoFeed, TiendaService, reiniciarCacheFeed } from './tienda.service';

/** Caché del feed en el servidor (SSR): el Apps Script tarda 3–7 s y no se puede pedir en cada render. */
describe('TiendaService en el servidor: caché del feed del CRM', () => {
  const producto = (id: string, precio: number): ProductoFeed => ({ id, nombre: 'GPS ' + id, categoria: 'GPS', precio, disponibilidad: 'BAJO PEDIDO' });
  let http: HttpTestingController;
  let svc: TiendaService;
  let ultimo: Producto[] = [];
  let t0: number;

  const accion = (a: string) => http.match((r) => r.params.get('action') === a);
  const responder = (feed: ProductoFeed[], version: number) => {
    accion('productos').forEach((r) => r.flush({ success: true, data: feed }));
    accion('catalogoEstado').forEach((r) => r.flush({ success: true, data: { version } }));
  };
  const enMinutos = (ms: number) => jasmine.clock().mockDate(new Date(t0 + ms));

  beforeEach(() => {
    reiniciarCacheFeed();
    jasmine.clock().install();
    t0 = Date.UTC(2026, 11, 15, 12);
    jasmine.clock().mockDate(new Date(t0));
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting(), { provide: PLATFORM_ID, useValue: 'server' }],
    });
    http = TestBed.inject(HttpTestingController);
    svc = TestBed.inject(TiendaService);
    svc.productos$.subscribe((l) => (ultimo = l));
  });

  afterEach(() => {
    http.verify();
    jasmine.clock().uninstall();
  });

  it('la primera vez descarga; el siguiente render sale del caché sin llamar al CRM', () => {
    responder([producto('PRD-1', 100000)], 3);
    expect(ultimo.map((p) => p.precio)).toEqual([100000]);
    enMinutos(CACHE_REVALIDAR_MS - 1);
    svc.recargar();
    expect(accion('productos').length + accion('catalogoEstado').length).withContext('sin llamadas').toBe(0);
    expect(ultimo.map((p) => p.precio)).toEqual([100000]);
  });

  it('pasado un minuto pregunta solo la versión: igual → caché; distinta → descarga de nuevo', () => {
    responder([producto('PRD-1', 100000)], 3);
    enMinutos(CACHE_REVALIDAR_MS + 1);
    svc.recargar();
    expect(accion('productos').length).toBe(0);
    accion('catalogoEstado').forEach((r) => r.flush({ success: true, data: { version: 3 } }));
    expect(ultimo.map((p) => p.precio)).toEqual([100000]);

    enMinutos(2 * CACHE_REVALIDAR_MS + 2);
    svc.recargar();
    accion('catalogoEstado')[0].flush({ success: true, data: { version: 4 } });
    responder([producto('PRD-1', 120000)], 4);
    expect(ultimo.map((p) => p.precio)).withContext('el CRM publicó un cambio').toEqual([120000]);
  });

  it('si el CRM falla y el caché sigue vigente, sirve el caché (no un catálogo inventado)', () => {
    responder([producto('PRD-1', 100000)], 3);
    enMinutos(CACHE_REVALIDAR_MS + 1);
    svc.recargar();
    accion('catalogoEstado')[0].flush({ success: true, data: { version: 4 } });
    // forkJoin cancela lo pendiente al fallar: la versión se responde antes que el feed caído.
    accion('catalogoEstado').forEach((r) => r.flush('caído', { status: 500, statusText: 'Error' }));
    accion('productos')[0].flush('caído', { status: 500, statusText: 'Error' });
    expect(ultimo.map((p) => p.precio)).toEqual([100000]);
    expect(svc.catalogoCaido()).toBeFalse();
  });

  it('a los 5 minutos descarga aunque la versión no cambie; si falla sin caché vigente, «No pudimos cargar»', () => {
    responder([producto('PRD-1', 100000)], 0);
    enMinutos(CACHE_TTL_MS + 1);
    svc.recargar();
    accion('catalogoEstado').forEach((r) => r.flush({ success: true, data: { version: 0 } }));
    accion('productos')[0].flush('caído', { status: 500, statusText: 'Error' });
    expect(ultimo).withContext('sin productos de respaldo').toEqual([]);
    expect(svc.catalogoCaido()).toBeTrue();
  });

  it('no muestra lo agotado, ni un precio que redondea a 0, ni un id repetido (la ficha y el cobro no deben diferir)', () => {
    responder(
      [
        producto('PRD-1', 100000),
        { ...producto('AGOTADO', 1000), disponibilidad: 'AGOTADO', stock: 0 },
        // 0 unidades informadas: agotado aunque no venga marcado AGOTADO (decisión de Cristian, 2026-12-21).
        { ...producto('CERO', 1000), stock: 0 },
        { ...producto('FRACCION', 1000), stock: 1.5 },
        producto('CENTAVOS', 0.3),
        producto('DUP', 6068),
        producto('dup ', 24371),
      ],
      0,
    );
    expect(ultimo.map((p) => p.slug)).toEqual(['prd-1']);
  });
});
