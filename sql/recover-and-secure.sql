-- ============================================================
-- [OBSOLETO — NO EJECUTAR] Ver sql/migrate-to-auth.sql
-- ============================================================
-- Este script pertenece al sistema ANTIGUO de token compartido
-- (valid_tokens + x-auth-token). La app ya migró a Supabase Auth
-- (email + contraseña), que ELIMINA valid_tokens: la rotación de
-- token de este archivo ya no tiene efecto.
-- Se conserva solo como referencia histórica de los agujeros que
-- se cerraron (política USING (TRUE) en valid_tokens, RLS de
-- status, índices inexistentes).
-- ============================================================

-- ============================================================
-- WatchLog - Recuperación y seguridad (LEGACY)
-- Ejecutar en: https://supabase.com/dashboard → [Proyecto] → SQL Editor → New query
-- ============================================================

-- ------------------------------------------------------------
-- 1) Token de la app (HISTÓRICO — este script ya se ejecutó)
--    Tras la migración a Supabase Auth (migrate-to-auth.sql)
--    la tabla valid_tokens se elimina y este token deja de existir.
--    Solo queda aquí como registro; NO lo uses.
-- ------------------------------------------------------------
INSERT INTO valid_tokens (token, description, active)
VALUES (
  '<token-ya-desactivado-no-usar>',
  'WatchLog app (rotado 2026-12-04)',
  TRUE
)
ON CONFLICT (token) DO NOTHING;

-- ------------------------------------------------------------
-- 2) CERRAR EL AGUJERO CRÍTICO
--    Antes: la tabla valid_tokens tenía una política
--    "Allow token validation" con USING (TRUE), así que CUALQUIERA
--    con la clave anónima (que es pública en el JavaScript del front)
--    podía hacer GET /rest/v1/valid_tokens y leer todos los tokens.
--    Con un token robado podía insertar/borrar TODOS tus datos.
--
--    Solución: la función pasa a SECURITY DEFINER (lee la tabla como
--    su dueño, sin pasar por RLS) y se elimina la política abierta.
--    Así la función sigue validando, pero nadie puede leer los tokens.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION check_auth_token()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM valid_tokens
    WHERE token = current_setting('request.headers', true)::json->>'x-auth-token'
      AND active = TRUE
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- verify_token: el FRONTEND valida el token aquí (POST /rest/v1/rpc/verify_token)
-- en lugar de compararlo con un valor embebido en el JavaScript público.
-- SECURITY DEFINER + search_path fijo: lee valid_tokens aunque RLS la bloquee.
CREATE OR REPLACE FUNCTION verify_token(p_token TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM valid_tokens
    WHERE token = p_token
      AND active = TRUE
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION verify_token(TEXT) TO anon, authenticated;

-- El RLS de valid_tokens ya no tiene políticas de acceso (nadie puede leer
-- la tabla desde el cliente), así que aseguramos que esté activado:
ALTER TABLE valid_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow token validation" ON valid_tokens;

-- Índices de versiones antiguas sobre columnas que ya no existen (no-op si no están):
DROP INDEX IF EXISTS idx_movies_user_token;
DROP INDEX IF EXISTS idx_series_user_token;

-- ------------------------------------------------------------
-- 3) La tabla de estados pasa a ser de solo lectura para el cliente
--    (antes, sin RLS, cualquiera podía modificar o borrar estados)
-- ------------------------------------------------------------
ALTER TABLE status ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access" ON status;
CREATE POLICY "Allow public read access"
  ON status FOR SELECT
  USING (TRUE);
-- No se crean políticas de INSERT/UPDATE/DELETE → el cliente no puede tocarla.
-- Tú puedes seguir editándola desde este SQL Editor (postgres no pasa por RLS).

-- ------------------------------------------------------------
-- 4) Verificación
-- ------------------------------------------------------------
-- Tus tokens (debe aparecer el de arriba, active = true):
SELECT id, description, active, created_at FROM valid_tokens;

-- Políticas RLS activas por tabla (valid_tokens NO debe aparecer con SELECT):
SELECT tablename, policyname, cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
