-- ============================================
-- WatchLog - Supabase Database Setup
-- ============================================
-- Run this SQL in your Supabase project's SQL Editor
-- Go to: https://supabase.com/dashboard → [Project] → SQL Editor
--
-- AUTENTICACIÓN: Supabase Auth (email + contraseña). NO hay tabla de
-- tokens ni secretos en el JavaScript de la web. Antes de usar la app:
--   Dashboard → Authentication → Providers → Email:
--     - Enable Email provider
--     - OFF "Confirm email"
--     - ON "Allow new users to sign up" (apágalo tras crear tu cuenta)

-- ============================================
-- 1. CREATE TABLES
-- ============================================

-- Statuses table
CREATE TABLE IF NOT EXISTS status (
  id SERIAL PRIMARY KEY,
  description VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uk_status_description UNIQUE (description)
);

-- NOTA: la autenticación es Supabase Auth (auth.uid()); no existe
-- ninguna tabla de tokens en este esquema.

-- Movies table
CREATE TABLE IF NOT EXISTS movies (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  year INTEGER,
  poster_path VARCHAR(500),
  director VARCHAR(255),
  genres TEXT,
  status_id INTEGER NOT NULL REFERENCES status(id),
  rating DECIMAL(2,1) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT rating_check CHECK (rating IS NULL OR (rating >= 0.5 AND rating <= 5 AND rating * 10 % 5 = 0))
);

-- Series table
CREATE TABLE IF NOT EXISTS series (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  year INTEGER,
  poster_path VARCHAR(500),
  genres TEXT,
  total_seasons INTEGER,
  current_season INTEGER DEFAULT 1,
  status_id INTEGER NOT NULL REFERENCES status(id),
  rating DECIMAL(2,1) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT rating_check_series CHECK (rating IS NULL OR (rating >= 0.5 AND rating <= 5 AND rating * 10 % 5 = 0))
);

-- Books table (PHASE 4)
CREATE TABLE IF NOT EXISTS books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  year INTEGER,
  isbn VARCHAR(20),
  cover_path VARCHAR(500),
  genres TEXT,
  total_pages INTEGER,
  status_id INTEGER NOT NULL REFERENCES status(id),
  rating DECIMAL(2,1) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT rating_check_books CHECK (rating IS NULL OR (rating >= 0.5 AND rating <= 5 AND rating * 10 % 5 = 0))
);

-- ============================================
-- 2. INSERT DEFAULT STATUSES
-- ============================================

-- Statuses for Movies (3 states)
INSERT INTO status (description) VALUES
  ('Pending'),
  ('Watched'),
  ('Favorite')
ON CONFLICT (description) DO NOTHING;

-- Statuses for Series (4 states - includes Watching)
INSERT INTO status (description) VALUES
  ('Watching')
ON CONFLICT (description) DO NOTHING;

-- Statuses for Books (4 states - PHASE 4)
INSERT INTO status (description) VALUES
  ('Reading'),
  ('Read')
ON CONFLICT (description) DO NOTHING;

-- ============================================
-- 3. CREATE INDEXES
-- ============================================

-- Index for faster movie searches by title
CREATE INDEX IF NOT EXISTS idx_movies_title ON movies(title);

-- Index for faster movie searches by year
CREATE INDEX IF NOT EXISTS idx_movies_year ON movies(year);

-- Index for faster filtering by status
CREATE INDEX IF NOT EXISTS idx_movies_status_id ON movies(status_id);

-- NOTA: en versiones antiguas había aquí un índice sobre movies(user_token),
-- pero esa columna no existe (causaba error al ejecutar este script).

-- Index for rating (para filtros y ordenamiento)
CREATE INDEX IF NOT EXISTS idx_movies_rating ON movies(rating DESC);

-- Index for director searches
CREATE INDEX IF NOT EXISTS idx_movies_director ON movies(director);

-- Index for genre searches (using GiST for text search)
CREATE INDEX IF NOT EXISTS idx_movies_genres ON movies(genres);

-- SERIES INDEXES
-- Index for faster series searches by title
CREATE INDEX IF NOT EXISTS idx_series_title ON series(title);

-- Index for faster series searches by year
CREATE INDEX IF NOT EXISTS idx_series_year ON series(year);

-- Index for faster filtering by status (series)
CREATE INDEX IF NOT EXISTS idx_series_status_id ON series(status_id);

-- Index for rating (series)
CREATE INDEX IF NOT EXISTS idx_series_rating ON series(rating DESC);

-- Index for genres searches (series)
CREATE INDEX IF NOT EXISTS idx_series_genres ON series(genres);

-- BOOKS INDEXES (PHASE 4)
-- Index for faster book searches by title
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);

-- Index for faster book searches by author
CREATE INDEX IF NOT EXISTS idx_books_author ON books(author);

-- Index for faster book searches by year
CREATE INDEX IF NOT EXISTS idx_books_year ON books(year);

-- Index for faster filtering by status (books)
CREATE INDEX IF NOT EXISTS idx_books_status_id ON books(status_id);

-- Index for rating (books)
CREATE INDEX IF NOT EXISTS idx_books_rating ON books(rating DESC);

-- Index for genres searches (books)
CREATE INDEX IF NOT EXISTS idx_books_genres ON books(genres);

-- Index for ISBN lookups
CREATE INDEX IF NOT EXISTS idx_books_isbn ON books(isbn);

-- ============================================
-- 4. ENABLE ROW LEVEL SECURITY (RLS)
--    Lectura pública (USING TRUE): la app se navega sin sesión.
--    Escritura con sesión: auth.uid() = usuario logueado en Supabase Auth.
-- ============================================

-- MOVIES RLS
ALTER TABLE movies ENABLE ROW LEVEL SECURITY;

-- SELECT abierto (ver la lista sin loguearse)
DROP POLICY IF EXISTS "auth_select" ON movies;
DROP POLICY IF EXISTS "public_select" ON movies;
CREATE POLICY "public_select" ON movies
  FOR SELECT USING (TRUE);

-- INSERT/UPDATE/DELETE exigen sesión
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

-- SERIES RLS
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

-- BOOKS RLS (PHASE 4)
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

-- ============================================
-- 5. AUTO-UPDATE TIMESTAMP
-- ============================================

-- Create function to update updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update timestamp
DROP TRIGGER IF EXISTS update_movies_updated_at ON movies;
CREATE TRIGGER update_movies_updated_at
  BEFORE UPDATE ON movies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to auto-update timestamp for series
DROP TRIGGER IF EXISTS update_series_updated_at ON series;
CREATE TRIGGER update_series_updated_at
  BEFORE UPDATE ON series
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to auto-update timestamp for books (PHASE 4)
DROP TRIGGER IF EXISTS update_books_updated_at ON books;
CREATE TRIGGER update_books_updated_at
  BEFORE UPDATE ON books
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 6. READ-ONLY status TABLE
-- ============================================

-- La tabla de estados es de solo lectura para el cliente
-- (la lee también el workflow "Keep Supabase Alive" sin sesión)
ALTER TABLE status ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access" ON status;
CREATE POLICY "Allow public read access"
  ON status FOR SELECT
  USING (TRUE);
-- Sin políticas de INSERT/UPDATE/DELETE → el cliente no puede modificar estados

-- ============================================
-- 7. CREATE YOUR USER (Supabase Auth)
-- ============================================
-- No hay tokens que insertar. Crea tu cuenta desde la propia web
-- (modal de login → Sign up) con email y contraseña, o desde
-- Dashboard → Authentication → Users → Add user.
--
-- Recomendado tras crear tu cuenta:
--   Dashboard → Authentication → Providers → Email:
--     OFF "Allow new users to sign up"  (solo tú tienes cuenta)

-- ============================================
-- HELPFUL QUERIES
-- ============================================

-- View all users (to verify setup)
-- SELECT id, email, created_at FROM auth.users;

-- View movies count by status
-- SELECT s.description, COUNT(m.id) as count 
-- FROM movies m 
-- RIGHT JOIN status s ON m.status_id = s.id 
-- GROUP BY s.id, s.description;

-- View series count by status
-- SELECT s.description, COUNT(ser.id) as count 
-- FROM series ser 
-- RIGHT JOIN status s ON ser.status_id = s.id 
-- GROUP BY s.id, s.description;

-- View books count by status (PHASE 4)
-- SELECT s.description, COUNT(b.id) as count 
-- FROM books b 
-- RIGHT JOIN status s ON b.status_id = s.id 
-- GROUP BY s.id, s.description;

-- Revoke access: borra la usuario desde
--   Dashboard → Authentication → Users → Delete user

-- Delete all movies (be careful!)
-- DELETE FROM movies;

-- Delete all series (be careful!)
-- DELETE FROM series;

-- Delete all books (be careful!)
-- DELETE FROM books;

-- ============================================
-- MIGRATIONS (IF ADDING NEW COLUMNS TO EXISTING DB)
-- ============================================
-- Run these if you already have a movies table and need to add director and genres columns:

-- ALTER TABLE movies ADD COLUMN IF NOT EXISTS director VARCHAR(255);
-- ALTER TABLE movies ADD COLUMN IF NOT EXISTS genres TEXT;

-- ============================================
-- MIGRATIONS (IF ADDING SERIES TABLE TO EXISTING DB - PHASE 3)
-- ============================================
-- Run these if you already have an existing database and want to add series support:

-- Create series table (copy from section 1 above)
-- ALTER TABLE series ENABLE ROW LEVEL SECURITY;
-- Create all series indexes (copy from section 3 above)
-- Create all series RLS policies (copy from section 4 above)
-- Create trigger for auto-timestamp (copy from section 5 above)

-- ============================================
-- MIGRATIONS (IF ADDING BOOKS TABLE TO EXISTING DB - PHASE 4)
-- ============================================
-- Run these if you already have an existing database and want to add books support:

-- Create books table (copy from section 1 above)
-- ALTER TABLE books ENABLE ROW LEVEL SECURITY;
-- Create all books indexes (copy from section 3 above)
-- Create all books RLS policies (copy from section 4 above)
-- Create trigger for auto-timestamp (copy from section 5 above)

-- ============================================
-- SECURITY CHECKLIST
-- ============================================
-- ✓ Row Level Security (RLS) enabled on tables
-- ✓ Políticas basadas en auth.uid() (Supabase Auth): sin secretos en el cliente
-- ✓ Sin tabla de tokens: nada que filtrar en el bundle de JavaScript
-- ✓ Tabla status de solo lectura para el cliente
-- ✓ Indexes created for performance
-- ✓ Timestamps auto-updated
-- ✓ All default status inserted
-- ⚠️ TODO: Crea tu cuenta (web o Dashboard → Authentication → Users)
--          y apaga "Allow new users to sign up" en Providers → Email
-- ⚠️ TODO: Never commit .env file with keys to git!
-- ⚠️ TODO: Use HTTPS only in production (Netlify provides this)
-- ⚠️ TODO: Activa los backups automáticos (.github/workflows/backup-database.yml)
