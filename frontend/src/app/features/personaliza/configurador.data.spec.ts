import { ACTIVOS, CATALOGO, PLANES, definirPlan, esCompatible, normalizarPrecio } from './configurador.data';

describe('configurador.data', () => {
  it('normalizarPrecio corrige miles escritos con punto en el legacy', () => {
    expect(normalizarPrecio(627.2)).toBe(627200);
    expect(normalizarPrecio(831.999)).toBe(831999);
    expect(normalizarPrecio(153051.14)).toBe(153051);
  });

  it('definirPlan sigue las reglas del legacy contando unidades GPS', () => {
    expect(definirPlan(1, 'carro')).toBe('start');
    expect(definirPlan(1, 'camion')).toBe('start');
    expect(definirPlan(4, 'camion')).toBe('starter');
    expect(definirPlan(6, 'carga')).toBe('starter');
    expect(definirPlan(7, 'carro')).toBe('enterprise');
    expect(definirPlan(1, 'flotas')).toBe('enterprise');
  });

  it('los planes tienen 7, 12 y 23 alertas', () => {
    expect(PLANES.start.alertas.length).toBe(7);
    expect(PLANES.starter.alertas.length).toBe(12);
    expect(PLANES.enterprise.alertas.length).toBe(23);
  });

  it('la compatibilidad funciona en ambos sentidos del campo Compatible', () => {
    // STRT6 declara compatibles a STRT9/10; STRT9 no lista a STRT6.
    expect(esCompatible(CATALOGO['STRT9'], [CATALOGO['STRT6']])).toBeTrue();
    expect(esCompatible(CATALOGO['STRT8'], [CATALOGO['STRT7']])).toBeFalse();
    expect(esCompatible(CATALOGO['STRT8'], [])).toBeFalse();
  });

  it('cada zona usa equipos del catálogo, válidos para su activo, y empieza por el rastreador', () => {
    for (const a of ACTIVOS) {
      expect(a.zonas[0].id).withContext(a.id).toBe('rastreador');
      for (const z of a.zonas) {
        expect(z.x).toBeGreaterThan(0);
        expect(z.y).toBeLessThan(100);
        for (const id of z.dispositivos) {
          const d = CATALOGO[id];
          expect(d).withContext(`${a.id}/${z.id}/${id}`).toBeDefined();
          expect(d.activos).withContext(`${a.id}/${id}`).toContain(a.id);
          expect(d.precio).toBeGreaterThan(1000);
        }
      }
    }
  });
});
