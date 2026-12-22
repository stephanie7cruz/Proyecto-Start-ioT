-- IOT-CAT-06 (observación de QE): el costo de proveedor se guarda en la línea del pedido. Desde que los precios
-- salen del feed del CRM, pedido_item.producto_id queda en null y el costo de lo vendido ya no puede leerse de
-- producto.costo. Aditiva: los pedidos viejos copian el costo que tenían por su producto.
ALTER TABLE pedido_item ADD COLUMN costo_unitario NUMERIC(14,2);
UPDATE pedido_item SET costo_unitario = (SELECT p.costo FROM producto p WHERE p.id = pedido_item.producto_id)
WHERE producto_id IS NOT NULL;
