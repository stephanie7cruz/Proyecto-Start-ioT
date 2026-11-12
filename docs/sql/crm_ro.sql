-- Rol de solo lectura para el CRM (Apps Script por JDBC). Correr una vez por entorno en Postgres (Neon),
-- después de que Flyway cree las vistas v_crm_* (V1__esquema.sql). Cambia la contraseña y guárdala en
-- Script Properties del CRM como DB_URL = jdbc:postgresql://HOST:5432/startiot?user=crm_ro&password=***&ssl=true
CREATE ROLE crm_ro LOGIN PASSWORD 'CAMBIAR';
GRANT CONNECT ON DATABASE startiot TO crm_ro;
GRANT USAGE ON SCHEMA public TO crm_ro;
GRANT SELECT ON v_crm_pedidos, v_crm_envios TO crm_ro;
ALTER ROLE crm_ro SET default_transaction_read_only = on;
