-- Plan del 22 nov 2026: cada producto declara lo que necesita para funcionar (requiere) y el catálogo de
-- espacios se completa con productos MOCK (origen = 'mock') que se pueden comprar. El usuario los reemplaza por
-- referencias reales de Dropi en /admin/catalogo (filtro «Mock»). Precios de referencia, no de proveedor.
ALTER TABLE producto ADD COLUMN requiere VARCHAR(500) NOT NULL DEFAULT '';
ALTER TABLE producto ADD COLUMN origen VARCHAR(20) NOT NULL DEFAULT 'dropi';

-- Vehículos: los rastreadores cableados necesitan el ramal de conexión.
UPDATE producto SET requiere = 'strt10' WHERE slug IN ('strt2', 'strt3', 'strt21');

-- Finca: no se usa electroimán (la V7 lo había sumado).
UPDATE producto SET activos = 'casa,apartamento,negocio' WHERE categoria = 'ACCESO';
UPDATE producto SET requiere = 'strt100' WHERE slug = 'strt102';

INSERT INTO producto (slug, nombre, descripcion, categoria, activos, precio, imagen, specs, compatibles, requiere, origen) VALUES
-- Complementos: se agregan solos cuando un equipo los necesita.
('strt202', 'FUENTE DE PODER 12 V 2 A', 'Alimenta el teleportero o la cerradura desde un tomacorriente.', 'COMPLEMENTO', '', 39900, NULL, '12 V,2 A,Bivoltio', '', '', 'mock'),
('strt205', 'MEMORIA MICROSD 64 GB', 'Guarda las grabaciones de la cámara cuando no hay internet.', 'COMPLEMENTO', '', 39900, NULL, '64 GB,Clase 10,Grabación continua', '', '', 'mock'),
-- Casa, apartamento y negocio.
('strt200', 'CERRADURA ELECTRÓNICA HUELLA Y CLAVE', 'Abre con huella, clave, tarjeta o desde el celular. Trae llave mecánica de respaldo.', 'CERRADURA', 'casa,apartamento,negocio', 459900, NULL, 'Huella,Clave,Tarjeta,App,Llave de respaldo', '', '', 'mock'),
('strt201', 'TELEPORTERO WIFI PANTALLA 7"', 'Mira y habla con quien timbra y abre la puerta desde adentro o desde el celular.', 'TELEPORTERO', 'casa,apartamento,negocio', 389900, NULL, 'Pantalla 7",Wifi,App,Apertura remota', '', 'strt202', 'mock'),
('strt203', 'CÁMARA WIFI INTERIOR 360°', 'Gira para ver toda la sala; te avisa si detecta movimiento o llanto.', 'CAMARA', 'casa,apartamento,negocio', 129900, NULL, '360°,Full HD,Visión nocturna,Audio de dos vías', '', 'strt205', 'mock'),
('strt204', 'CÁMARA WIFI EXTERIOR 2K', 'Vigila la entrada día y noche, resiste lluvia y te avisa por movimiento.', 'CAMARA', 'casa,apartamento,negocio', 219900, NULL, '2K,IP66,Visión nocturna a color,Alertas', '', 'strt205', 'mock'),
('strt206', 'SENSOR DE PUERTA Y VENTANA WIFI', 'Te avisa en el celular cuando se abre una puerta o ventana.', 'SENSOR', 'casa,apartamento,negocio', 49900, NULL, 'Wifi,Pila 1 año,Alerta al abrir', '', '', 'mock'),
-- Finca: sensores de movimiento con su panel, sirena y cámara solar.
('strt211', 'PANEL DE ALARMA WIFI Y GSM', 'El cerebro de la alarma: recibe los sensores, activa la sirena y te llama o avisa al celular.', 'ALARMA', 'finca,casa,negocio', 389900, NULL, 'Wifi,GSM,Batería de respaldo,App', '', '', 'mock'),
('strt210', 'SENSOR DE MOVIMIENTO EXTERIOR', 'Detecta personas en potreros, corrales y bodegas sin dispararse con animales pequeños.', 'SENSOR', 'finca', 149900, NULL, 'Exterior IP65,12 m,Inmune a mascotas de 25 kg', '', 'strt211', 'mock'),
('strt212', 'SIRENA EXTERIOR 110 dB', 'Suena fuerte y con luz cuando la alarma se dispara.', 'ALARMA', 'finca,casa,negocio', 89900, NULL, '110 dB,Estrobo,Exterior', '', 'strt211', 'mock'),
('strt213', 'CÁMARA SOLAR 4G', 'Vigila la finca sin cables ni wifi: panel solar y SIM 4G.', 'CAMARA', 'finca', 549900, NULL, 'Panel solar,4G,2K,Visión nocturna', '', 'strt205', 'mock');
