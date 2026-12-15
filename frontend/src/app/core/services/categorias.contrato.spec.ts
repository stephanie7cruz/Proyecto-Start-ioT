import contrato from './categorias.contrato.json';
import { categoriaDe } from './tienda.service';

// El mismo JSON lo corre backend/src/test/.../pedido/CategoriasContratoTest.java: si una regla cambia aquí y no
// en Precios.java, el servidor validaría el kit con otra categoría que la tienda (IOT-CAT-06).
describe('contrato de categoriaDe con el backend', () => {
  for (const c of contrato.casos) {
    it(`«${c.categoria}» / «${c.nombre}» → ${c.esperado}`, () => {
      expect(categoriaDe(c.categoria, c.nombre)).toBe(c.esperado);
    });
  }
});
