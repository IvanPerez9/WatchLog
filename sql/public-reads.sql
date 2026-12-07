-- ============================================================
-- WatchLog - Lectura pública / escritura con sesión
-- Ejecutar en: https://supabase.com/dashboard → [Proyecto] → SQL Editor
--
-- Antes: SELECT/INSERT/UPDATE/DELETE exigían sesión (auth.uid()).
-- Ahora:
--   * SELECT  → TRUE  (cualquiera puede VER la lista sin loguearse)
--   * INSERT / UPDATE / DELETE → siguen exigiendo sesión (auth.uid())
--
-- Es idempotente: se puede ejecutar tantas veces como se quiera.
-- ============================================================

-- ------------------------------------------------------------
-- 1) Borrar las políticas de SELECT antiguas (cualquier nombre
--    que pudieran tener) para no dejar dos SELECT sobre la misma tabla
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "auth_select" ON movies;
DROP POLICY IF EXISTS "Allow public read access" ON movies;
DROP POLICY IF EXISTS "movies_select_policy" ON movies;

DROP POLICY IF EXISTS "auth_select" ON series;
DROP POLICY IF EXISTS "Allow public read access" ON series;
DROP POLICY IF EXISTS "series_select_policy" ON series;

DROP POLICY IF EXISTS "auth_select" ON books;
DROP POLICY IF EXISTS "Allow public read access" ON books;
DROP POLICY IF EXISTS "books_select_policy" ON books;

-- ------------------------------------------------------------
-- 2) Nuevas políticas de SELECT: lectura abierta (USING TRUE)
--    Las de INSERT/UPDATE/DELETE NO se tocan: siguen con
--    auth.uid() IS NOT NULL → crear/editar/borrar pide login
-- ------------------------------------------------------------

CREATE POLICY "public_select" ON movies
  FOR SELECT USING (TRUE);

CREATE POLICY "public_select" ON series
  FOR SELECT USING (TRUE);

CREATE POLICY "public_select" ON books
  FOR SELECT USING (TRUE);

-- (la tabla `status` ya tenía lectura pública USING (TRUE),
--  no hace falta tocarla)

-- ------------------------------------------------------------
-- 3) VERIFICACIÓN
--    Debe mostrar, para cada tabla:
--      movies/series/books → 1 SELECT con TRUE + INSERT/UPDATE/DELETE con auth.uid()
--      status              → solo 1 SELECT con TRUE
-- ------------------------------------------------------------

SELECT tablename, policyname, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('movies', 'series', 'books', 'status')
ORDER BY tablename, cmd, policyname;
