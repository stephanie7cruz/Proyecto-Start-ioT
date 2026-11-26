import { ACTIVOS, Equipo, accesoriosDe, equiposDeEspacio, funcionaCon, requisitosDe, rastreadoresDe } from './configurador.data';
import { CATALOGO, CATALOGO_ESPACIOS, esCompatible, normalizarPrecio } from '../../../testing/catalogo-prueba';

/** El catálogo local con slugs en minúscula, como lo entrega la API. */
const CATALOGO_EQ: Equipo[] = Object.values(CATALOGO).map((d) => ({
  ...d, slug: d.id.toLowerCase(), compatibles: d.compatibles.map((c) => c.toLowerCase()), requiere: [],
}));

describe('configurador.data', () => {
  it('normalizarPrecio corrige miles escritos con punto en el legacy', () => {
    expect(normalizarPrecio(627.2)).toBe(627200);
    expect(normalizarPrecio(831.999)).toBe(831999);
    expect(normalizarPrecio(153051.14)).toBe(153051);
  });

  it('la compatibilidad funciona en ambos sentidos del campo Compatible', () => {
    // STRT6 declara compatibles a STRT9/10; STRT9 no lista a STRT6.
    expect(esCompatible(CATALOGO['STRT9'], [CATALOGO['STRT6']])).toBeTrue();
    expect(esCompatible(CATALOGO['STRT8'], [CATALOGO['STRT7']])).toBeFalse();
    expect(esCompatible(CATALOGO['STRT8'], [])).toBeFalse();
  });

  it('cada segmento tiene foto con crédito y puntos; los vehículos tienen rastreadores y los espacios no', () => {
    for (const a of ACTIVOS) {
      expect(a.imagen).withContext(a.id).toMatch(/^https:\/\//);
      if (!a.imagen.includes('unsplash')) expect(a.credito).withContext(a.id).toContain('Foto');
      expect(a.puntos.length).withContext(a.id).toBeGreaterThan(0);
      const gps = rastreadoresDe(a.id, CATALOGO_EQ);
      if (a.grupo === 'espacio') {
        expect(gps.length).withContext(a.id).toBe(0);
        continue;
      }
      expect(gps.length).withContext(a.id).toBeGreaterThan(0);
      // El kit inicial (primer GPS y sus accesorios) cabe en los puntos de la foto.
      const primero = rastreadoresDe(a.id, CATALOGO_EQ, a.puntos.length - 1)[0];
      expect(1 + accesoriosDe(a.id, primero, CATALOGO_EQ).length).withContext(`${a.id}/${primero.slug}`).toBeLessThanOrEqual(a.puntos.length);
    }
  });

  const eq = (slug: string, categoria: string, extra: Partial<Equipo> = {}): Equipo => ({
    slug, nombre: slug, descripcion: '', categoria, activos: [], precio: 1000, imagen: '', specs: [], compatibles: [], requiere: [], ...extra,
  });

  it('carro: el VT08F muestra micrófono, ramal y botón SOS', () => {
    const vt08f = CATALOGO_EQ.find((e) => e.slug === 'strt3')!;
    expect(accesoriosDe('carro', vt08f, CATALOGO_EQ).map((e) => e.slug).sort()).toEqual(['strt10', 'strt8', 'strt9']);
  });

  it('espacios: la finca usa sensores (no electroimán) y cada equipo trae lo que necesita para funcionar', () => {
    const cat = [...CATALOGO_EQ, ...CATALOGO_ESPACIOS];
    const finca = equiposDeEspacio('finca', cat).map((e) => e.categoria);
    expect(finca).not.toContain('ACCESO');
    expect(finca[0]).toBe('SENSOR');
    const casa = equiposDeEspacio('casa', cat);
    expect(casa.map((e) => e.categoria)).toContain('ACCESO');
    expect(casa.some((e) => e.categoria === 'COMPLEMENTO')).withContext('los complementos no son nodos').toBeFalse();
    const sensor = cat.find((e) => e.slug === 'strt210')!;
    expect(requisitosDe(sensor, cat).map((e) => e.slug)).toEqual(['strt211']);
    const teleportero = cat.find((e) => e.slug === 'strt201')!;
    expect(requisitosDe(teleportero, cat).map((e) => e.slug)).toEqual(['strt202']);
    // Cada espacio tiene un punto por equipo que puede mostrar.
    for (const a of ACTIVOS.filter((x) => x.grupo === 'espacio')) {
      expect(a.puntos.length).withContext(a.id).toBeGreaterThanOrEqual(equiposDeEspacio(a.id, cat).length);
    }
    expect(funcionaCon(eq('strt8', 'ACCESORIO'), undefined)).toBeFalse();
  });
});
