-- Envíos aceptados por día (UTC) para respetar el cupo del proveedor de correo.
CREATE TABLE alta_cupo (
    dia DATE PRIMARY KEY,
    enviados INTEGER NOT NULL
);
-- Fila de bloqueo del cupo, fuera del rango 0-63 que usan correo y origen.
INSERT INTO alta_mutex (id) VALUES (64);
