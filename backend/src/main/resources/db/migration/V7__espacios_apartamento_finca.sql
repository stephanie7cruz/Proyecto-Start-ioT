-- Configurador del 22 nov 2026: apartamento y finca se suman a casa y negocio como espacios.
-- El control de acceso existente sirve en los cuatro. Cerraduras electrónicas y teleporteros se cargan desde
-- /admin/catalogo (categorías CERRADURA y TELEPORTERO) cuando haya referencia de Dropi.
UPDATE producto SET activos = 'casa,apartamento,finca,negocio' WHERE categoria = 'ACCESO' AND activos = 'casa,negocio';
