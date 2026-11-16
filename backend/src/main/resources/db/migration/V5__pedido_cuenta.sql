-- Cuenta (correo del JWT) que hizo el pedido con sesión iniciada; alimenta "Mis pedidos".
ALTER TABLE pedido ADD COLUMN cuenta_correo VARCHAR(190);
CREATE INDEX ix_pedido_cuenta ON pedido (cuenta_correo, creado_en);
