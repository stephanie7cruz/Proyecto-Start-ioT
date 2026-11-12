import {
  ACTIVOS, CATALOGO, ESCENAS, Equipo, PLANES, candidatos, definirPlan, esCompatible, funcionaCon, necesitaRamal, normalizarPrecio,
} from './configurador.data';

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

  it('cada espacio usa equipos del catálogo válidos para él, con puntos dentro de la escena', () => {
    for (const [activo, objetivos] of Object.entries(ESCENAS)) {
      const vehiculo = ACTIVOS.find((a) => a.id === activo)!.grupo === 'vehiculo';
      expect(objetivos![0].base ?? false).withContext(activo).toBe(vehiculo);
      for (const o of objetivos!) {
        expect(o.x).toBeGreaterThan(0);
        expect(o.x).toBeLessThan(100);
        expect(o.y).toBeGreaterThan(0);
        expect(o.y).toBeLessThan(100);
        expect(!!o.slugs !== !!o.categorias).withContext(`${activo}/${o.id}`).toBeTrue();
        for (const s of o.slugs ?? []) {
          const d = CATALOGO[s.toUpperCase()];
          expect(d).withContext(`${activo}/${o.id}/${s}`).toBeDefined();
          expect(d.activos).withContext(`${activo}/${s}`).toContain(activo as never);
        }
      }
    }
  });

  const eq = (slug: string, categoria: string, extra: Partial<Equipo> = {}): Equipo => ({
    slug, nombre: slug, descripcion: '', categoria, activos: [], precio: 1000, imagen: '', specs: [], compatibles: [], ...extra,
  });

  it('candidatos filtra por categoría y espacio, y prefiere la palabra clave', () => {
    const cat = [
      eq('c1', 'CAMARA', { nombre: 'Domo interior' }),
      eq('c2', 'CAMARA', { nombre: 'Bala exterior', activos: ['casa'] }),
      eq('c3', 'CAMARA', { activos: ['negocio'] }),
      eq('a1', 'ACCESO'),
    ];
    const ext = ESCENAS.casa!.find((o) => o.id === 'camara-exterior')!;
    expect(candidatos(ext, 'casa', cat).map((e) => e.slug)).toEqual(['c2']);
    const alarma = ESCENAS.casa!.find((o) => o.id === 'alarma')!;
    expect(candidatos(alarma, 'casa', cat)).toEqual([]);
  });

  it('el ramal se agrega solo a los rastreadores cableados', () => {
    expect(necesitaRamal(eq('strt3', 'GPS', { compatibles: ['strt10'], specs: ['GSM'] }))).toBeTrue();
    expect(necesitaRamal(eq('strt6', 'GPS', { compatibles: ['strt10'], specs: ['OBD'] }))).toBeFalse();
    expect(necesitaRamal(undefined)).toBeFalse();
    expect(funcionaCon(eq('strt9', 'ACCESORIO'), eq('strt6', 'GPS', { compatibles: ['strt9'] }))).toBeTrue();
    expect(funcionaCon(eq('strt8', 'ACCESORIO'), undefined)).toBeFalse();
  });
});
