CREATE TABLE alta_correo (
    destino VARCHAR(64) NOT NULL UNIQUE,
    huella VARCHAR(64) PRIMARY KEY,
    vence TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX alta_vence ON alta_correo (vence);

-- Filas fijas para serializar incluso la primera solicitud de cada clave.
CREATE TABLE alta_mutex (id INTEGER PRIMARY KEY);
INSERT INTO alta_mutex (id)
SELECT a.n * 8 + b.n FROM (VALUES (0),(1),(2),(3),(4),(5),(6),(7)) a(n)
CROSS JOIN (VALUES (0),(1),(2),(3),(4),(5),(6),(7)) b(n);

CREATE TABLE alta_envio (
    destino VARCHAR(64) NOT NULL,
    origen VARCHAR(64) NOT NULL,
    vence TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX envio_destino ON alta_envio (destino, vence);
CREATE INDEX envio_origen ON alta_envio (origen, vence);
CREATE INDEX envio_vence ON alta_envio (vence);
