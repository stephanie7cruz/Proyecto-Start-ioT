-- Only for an isolated review after stopping all activation writers.
-- Shared staging rollback uses the previous image and retains additive tables.
BEGIN;
DO $$
BEGIN
 IF current_database() <> 'stg36' OR
    (SELECT version FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 1) IS DISTINCT FROM '12'
    OR NOT EXISTS (SELECT 1 FROM flyway_schema_history WHERE script = 'V12__alta.sql' AND success)
 THEN RAISE EXCEPTION 'Not a disposable stg36 database at V12';
 END IF;
END $$;
DROP TABLE alta_correo, alta_envio, alta_mutex;
DELETE FROM flyway_schema_history WHERE version = '12' AND script = 'V12__alta.sql';
COMMIT;
