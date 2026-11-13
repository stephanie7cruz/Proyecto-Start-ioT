-- Control de acceso para Casa y Oficina/local (configurador). Precios de referencia del mercado colombiano
-- (nov 2026: kits de electroimán con control remoto ~$330.000, con teclado ~$281.000); confirmar costo y precio
-- con el proveedor Dropi en /admin/catalogo y cargar allí la URL de la foto.
INSERT INTO producto (slug, nombre, descripcion, categoria, activos, precio, imagen, specs, compatibles) VALUES
('strt100', 'KIT ELECTROIMÁN CON CONTROL REMOTO', 'Abre la puerta con el control remoto o con el botón de salida. Incluye electroimán de 280 kg (600 lb), receptor inalámbrico, 2 controles, botón de salida y fuente de 12 V.', 'ACCESO', 'casa,negocio', 349900, NULL, '280 kg (600 lb),12 V,2 controles remotos,Botón de salida,Fuente incluida', 'strt102'),
('strt101', 'KIT TECLADO Y TARJETAS + ELECTROIMÁN', 'Abre con clave, tarjeta o llavero. Incluye teclado RFID, llaveros de proximidad, electroimán de 280 kg, botón de salida y fuente de 12 V.', 'ACCESO', 'casa,negocio', 299900, NULL, 'Teclado RFID,Llaveros de proximidad,280 kg (600 lb),Botón de salida,Fuente incluida', ''),
('strt102', 'CONTROL REMOTO ADICIONAL', 'Control extra para el kit de electroimán: uno para cada persona que entra.', 'ACCESO', 'casa,negocio', 34900, NULL, 'Inalámbrico,Llavero,Pila incluida', 'strt100');
