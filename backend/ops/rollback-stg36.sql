-- Only for an isolated review after stopping all activation writers.
-- Shared staging rollback uses the previous image and retains additive tables.
BEGIN;
DO $$
BEGIN
 IF current_database() <> 'stg36' OR
    (SELECT version FROM flyway_schema_history ORDER BY installed_rank DESC LIMIT 1) NOT IN ('12', '13')
    OR NOT EXISTS (SELECT 1 FROM flyway_schema_history WHERE script = 'V12__alta.sql' AND success)
 THEN RAISE EXCEPTION 'Not a disposable stg36 database at V12 or V13';
 END IF;
END $$;
DROP TABLE IF EXISTS alta_cupo;
DROP TABLE alta_correo, alta_envio, alta_mutex;
DELETE FROM flyway_schema_history WHERE (version, script) IN (('13', 'V13__alta_cupo.sql'), ('12', 'V12__alta.sql'));
COMMIT;
