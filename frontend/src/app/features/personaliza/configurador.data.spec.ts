import {
  ACTIVOS, CATALOGO, Equipo, PLANES, accesoriosDe, definirPlan, equiposDeEspacio, esCompatible, funcionaCon, normalizarPrecio, rastreadoresDe,
} from './configurador.data';

/** El catálogo local con slugs en minúscula, como lo entrega la API. */
const CATALOGO_EQ: Equipo[] = Object.values(CATALOGO).map((d) => ({
  ...d, slug: d.id.toLowerCase(), compatibles: d.compatibles.map((c) => c.toLowerCase()),
}));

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

  it('cada vehículo, persona y mascota tiene foto, coordenadas y rastreadores; casa y oficina no', () => {
    for (const a of ACTIVOS) {
      const gps = rastreadoresDe(a.id, CATALOGO_EQ);
      if (a.grupo === 'espacio') {
        expect(a.imagen).withContext(a.id).toContain('images.unsplash.com');
        expect(a.coords.length).withContext(a.id).toBeGreaterThan(0);
        expect(gps.length).withContext(a.id).toBe(0);
        continue;
      }
      expect(a.imagen).withContext(a.id).toContain('cloudinary');
      expect(gps.length).withContext(a.id).toBeGreaterThan(0);
      // El kit inicial (primer GPS y sus accesorios) cabe en los círculos de la foto.
      const primero = rastreadoresDe(a.id, CATALOGO_EQ, a.coords.length - 1)[0];
      expect(1 + accesoriosDe(a.id, primero, CATALOGO_EQ).length).withContext(`${a.id}/${primero.slug}`).toBeLessThanOrEqual(a.coords.length);
    }
  });

  const eq = (slug: string, categoria: string, extra: Partial<Equipo> = {}): Equipo => ({
    slug, nombre: slug, descripcion: '', categoria, activos: [], precio: 1000, imagen: '', specs: [], compatibles: [], ...extra,
  });

  it('carro: el VT08F muestra micrófono, ramal y botón SOS', () => {
    const vt08f = CATALOGO_EQ.find((e) => e.slug === 'strt3')!;
    expect(accesoriosDe('carro', vt08f, CATALOGO_EQ).map((e) => e.slug).sort()).toEqual(['strt10', 'strt8', 'strt9']);
  });

  it('casa y oficina toman acceso, cámaras y alarmas del catálogo', () => {
    const cat = [eq('e1', 'ACCESO', { activos: ['casa'] }), eq('c1', 'CAMARA'), eq('c2', 'CAMARA', { activos: ['negocio'] }), eq('g1', 'GPS')];
    expect(equiposDeEspacio('casa', cat).map((e) => e.slug).sort()).toEqual(['c1', 'e1']);
    expect(funcionaCon(eq('strt8', 'ACCESORIO'), undefined)).toBeFalse();
  });
});
