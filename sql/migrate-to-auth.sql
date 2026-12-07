-- ============================================================
-- WatchLog - Migración a Supabase Auth (plan gratis, $0)
-- Ejecutar en: https://supabase.com/dashboard → [Proyecto] → SQL Editor
--
-- ORDEN RECOMENDADO:
--   1. Dashboard → Authentication → Providers → Email:
--      - Enable Email provider
--      - OFF "Confirm email"
--      - ON "Allow new users to sign up" (se apaga al final)
--   2. Desplegar el nuevo código (login con email/contraseña)
--   3. Ejecutar ESTE script
--   4. Entrar a la web y crear tu cuenta
--   5. Dashboard → Authentication → Providers → Email:
--      - OFF "Allow new users to sign up" (solo tú tienes cuenta)
-- ============================================================

-- ------------------------------------------------------------
--1) ELIMINAR EL SISTEMA DE TOKENS
-- ------------------------------------------------------------

-- Se dropean AMBAS familias de nombres en las 3 tablas:
--   a) nombres "Allow ..." (los que realmente están en producción, creados
--      por SUPABASE_SETUP.sql) y b) nombres movies_*_policy (versiones
--      antiguas). DROP POLICY IF EXISTS es no-op si no existen.
-- IMPORTANTE: sin esto, la lectura pública de movies seguiría abierta.
DROP POLICY IF EXISTS "Allow public read access" ON movies;
DROP POLICY IF EXISTS "Allow insert with valid token" ON movies;
DROP POLICY IF EXISTS "Allow update with valid token" ON movies;
DROP POLICY IF EXISTS "Allow delete with valid token" ON movies;
DROP POLICY IF EXISTS "movies_select_policy" ON movies;
DROP POLICY IF EXISTS "movies_insert_policy" ON movies;
DROP POLICY IF EXISTS "movies_update_policy" ON movies;
DROP POLICY IF EXISTS "movies_delete_policy" ON movies;

DROP POLICY IF EXISTS "Allow public read access" ON series;
DROP POLICY IF EXISTS "Allow insert with valid token" ON series;
DROP POLICY IF EXISTS "Allow update with valid token" ON series;
DROP POLICY IF EXISTS "Allow delete with valid token" ON series;
DROP POLICY IF EXISTS "series_select_policy" ON series;
DROP POLICY IF EXISTS "series_insert_policy" ON series;
DROP POLICY IF EXISTS "series_update_policy" ON series;
DROP POLICY IF EXISTS "series_delete_policy" ON series;

DROP POLICY IF EXISTS "Allow public read access" ON books;
DROP POLICY IF EXISTS "Allow insert with valid token" ON books;
DROP POLICY IF EXISTS "Allow update with valid token" ON books;
DROP POLICY IF EXISTS "Allow delete with valid token" ON books;
DROP POLICY IF EXISTS "books_select_policy" ON books;
DROP POLICY IF EXISTS "books_insert_policy" ON books;
DROP POLICY IF EXISTS "books_update_policy" ON books;
DROP POLICY IF EXISTS "books_delete_policy" ON books;

-- Tabla y funciones de tokens: fuera (en este orden: sin referencias)
DROP TABLE IF EXISTS valid_tokens;
DROP FUNCTION IF EXISTS check_auth_token();
DROP FUNCTION IF EXISTS verify_token(TEXT); -- por si se llegó a crear antes

-- ------------------------------------------------------------
-- 2) NUEVAS POLÍTICAS: SELECT público, escritura con sesión
--    Lectura  → TRUE            (la app se navega sin loguearse)
--    Escritura→ auth.uid()      (crear/editar/borrar pide login)
--    Ningún secreto vive en el JavaScript de la web
-- ------------------------------------------------------------

-- MOVIES
ALTER TABLE movies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "auth_select" ON movies;
DROP POLICY IF EXISTS "public_select" ON movies;
CREATE POLICY "public_select" ON movies
  FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "auth_insert" ON movies;
CREATE POLICY "auth_insert" ON movies
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_update" ON movies;
CREATE POLICY "auth_update" ON movies
  FOR UPDATE USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_delete" ON movies;
CREATE POLICY "auth_delete" ON movies
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- SERIES
ALTER TABLE series ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "auth_select" ON series;
DROP POLICY IF EXISTS "public_select" ON series;
CREATE POLICY "public_select" ON series
  FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "auth_insert" ON series;
CREATE POLICY "auth_insert" ON series
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_update" ON series;
CREATE POLICY "auth_update" ON series
  FOR UPDATE USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_delete" ON series;
CREATE POLICY "auth_delete" ON series
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- BOOKS
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "auth_select" ON books;
DROP POLICY IF EXISTS "public_select" ON books;
CREATE POLICY "public_select" ON books
  FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS "auth_insert" ON books;
CREATE POLICY "auth_insert" ON books
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_update" ON books;
CREATE POLICY "auth_update" ON books
  FOR UPDATE USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_delete" ON books;
CREATE POLICY "auth_delete" ON books
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- NOTA: la tabla `status` se queda con lectura pública (USING TRUE)
-- porque la lee el workflow "Keep Supabase Alive" sin sesión.
-- Es información no sensible (Pending/Seen/Favorite/...).

-- ------------------------------------------------------------
-- 3) VERIFICACIÓN
-- ------------------------------------------------------------
-- La tabla de tokens ya no debe existir (esperado: "relation does not exist"):
-- SELECT * FROM valid_tokens;

-- Debe mostrar SELECT con TRUE (lectura pública) y INSERT/UPDATE/DELETE
-- con auth.uid() en movies/series/books, y solo lectura pública en status:
SELECT tablename, policyname, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
