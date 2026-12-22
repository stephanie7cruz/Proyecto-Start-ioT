CREATE TABLE cierre_inventario (id INTEGER PRIMARY KEY);
INSERT INTO cierre_inventario VALUES (1);
ALTER TABLE pedido_item ADD COLUMN reserva BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX pedido_item_reserva ON pedido_item (slug, reserva);
