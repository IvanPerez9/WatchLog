#!/usr/bin/env node
/**
 * Importa los backups JSON de WatchLog a Supabase (REST / PostgREST)
 *
 * Uso:
 *   node scripts/import-backup.mjs               # importa todo
 *   node scripts/import-backup.mjs --dry-run     # solo muestra qué haría
 *
 * Opcional:
 *   --movies <ruta.json>   # archivo de películas (por defecto: detecta en ./backup)
 *   --series <ruta.json>   # archivo de series     (por defecto: detecta en ./backup)
 *
 * Requiere en .env:
 *   VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
 *   + SUPABASE_SERVICE_ROLE_KEY  (recomendado)
 *     o bien VITE_SUPABASE_EMAIL + VITE_SUPABASE_PASSWORD
 *   (ver scripts/supabase-auth.mjs; VITE_AUTH_TOKEN ya no existe)
 *
 * NOTA: tras la migración a Supabase Auth el RLS exige auth.uid() o la
 * service role key; sin eso las inserciones se rechazan.
 */

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join, isAbsolute } from 'node:path';
import { getAuthHeaders } from './supabase-auth.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const DRY_RUN = process.argv.includes('--dry-run');

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

const argValue = (name) => {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : null;
};

function loadEnv(path) {
  const env = {};
  if (!existsSync(path)) return env;
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

const env = loadEnv(join(ROOT, '.env'));
const SUPABASE_URL = env.VITE_SUPABASE_URL;
const ANON_KEY = env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !ANON_KEY) {
  console.error('❌ Falta configuración en .env (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)');
  process.exit(1);
}

// JWT para RLS: service role key o login con email/contraseña
let AUTH_HEADERS;
try {
  AUTH_HEADERS = await getAuthHeaders({ url: SUPABASE_URL, anonKey: ANON_KEY, env });
} catch (e) {
  console.error('❌ ' + e.message);
  process.exit(1);
}

async function rest(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      ...AUTH_HEADERS,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = typeof data === 'object' ? JSON.stringify(data) : text;
    const err = new Error(`HTTP ${res.status} en ${path}: ${msg}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function hintForAuthError(err) {
  if (err.status === 401 || err.status === 403 || /row-level security|42501/i.test(err.message)) {
    console.error('\n⚠️  El RLS rechazó la escritura. Comprueba:');
    console.error('     - Que se haya ejecutado sql/migrate-to-auth.sql en el SQL Editor.');
    console.error('     - Que .env tenga SUPABASE_SERVICE_ROLE_KEY (o VITE_SUPABASE_EMAIL/PASSWORD).\n');
  }
}

// ---------------------------------------------------------------------------
// Resolución de archivos de backup
// ---------------------------------------------------------------------------

function resolveBackupFiles() {
  const moviesArg = argValue('--movies');
  const seriesArg = argValue('--series');
  if (moviesArg && seriesArg) {
    return { movies: resolve(moviesArg), series: resolve(seriesArg) };
  }

  const backupDir = join(ROOT, 'backup');
  const files = existsSync(backupDir)
    ? readdirSync(backupDir)
        .filter((f) => f.toLowerCase().endsWith('.json'))
        .map((f) => join(backupDir, f))
    : [];

  // Ordena por cantidad de elementos: el más grande son películas, el otro series
  const counted = files
    .map((f) => {
      try {
        const data = JSON.parse(readFileSync(f, 'utf8'));
        const arr = Array.isArray(data) ? data : data.movies ?? data.series ?? [];
        return { file: f, count: arr.length };
      } catch {
        return { file: f, count: -1 };
      }
    })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);

  if (counted.length < 2) {
    console.error('❌ No se encontraron 2 archivos JSON válidos en ./backup');
    console.error('   Pasa las rutas manualmente: --movies <ruta> --series <ruta>');
    process.exit(1);
  }
  return { movies: counted[0].file, series: counted[1].file };
}

// ---------------------------------------------------------------------------
// Transformación de filas
// ---------------------------------------------------------------------------

// El JSON exporta "Watched", pero en la BD viva el estado se llama "Seen"
const STATUS_ALIASES = { Watched: 'Seen' };

const dupKey = (table, title, year) =>
  `${table}:${String(title).trim().toLowerCase()}|${year ?? ''}`;

function makeMapper(table, statusByDesc) {
  return (item) => {
    const desc = STATUS_ALIASES[item.status] ?? item.status;
    const statusId = statusByDesc.get(desc) ?? statusByDesc.get(item.status);
    if (!statusId) {
      const e = new Error(`Estado desconocido "${item.status}" para "${item.title}"`);
      e.skip = true;
      throw e;
    }
    const row = {
      title: item.title,
      year: item.year ?? null,
      poster_path: item.posterPath ?? null,
      status_id: statusId,
      rating: item.rating ?? null,
    };
    if (item.addedDate) row.created_at = item.addedDate;
    if (item.updatedDate) row.updated_at = item.updatedDate;
    return row;
  };
}

const chunk = (arr, size) => {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function importTable(table, file, statusByDesc, existing) {
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const items = Array.isArray(raw) ? raw : raw.movies ?? raw.series ?? [];

  const mapRow = makeMapper(table, statusByDesc);
  // Mejor fila por clave (título+año): si hay duplicados nos quedamos con la más completa
  const best = new Map();
  const skippedDup = [];
  const skippedErr = [];

  const score = (row, item) =>
    (row.rating != null ? 2 : 0) + (item.status && item.status !== 'Pending' ? 1 : 0);

  for (const item of items) {
    if (!item?.title) continue;
    const k = dupKey(table, item.title, item.year);
    if (existing.has(k)) {
      skippedDup.push(item.title);
      continue;
    }
    try {
      const row = mapRow(item);
      const prev = best.get(k);
      if (!prev || score(row, item) > prev.score) {
        best.set(k, { row, score: score(row, item) });
      }
    } catch (e) {
      skippedErr.push(`${item.title} (${e.message})`);
    }
  }

  const toInsert = [...best.values()].map((v) => v.row);
  const merged = items.length - toInsert.length - skippedDup.length - skippedErr.length;

  console.log(`\n📁 ${table.toUpperCase()} ← ${file}`);
  console.log(`   En archivo: ${items.length} | A importar: ${toInsert.length} | Ya en BD: ${skippedDup.length} | Duplicados fusionados: ${merged} | Errores: ${skippedErr.length}`);
  if (skippedDup.length) console.log(`   Omitidos (ya en BD): ${skippedDup.join(', ')}`);
  if (merged > 0) console.log(`   Nota: los duplicados se fusionaron quedándose con la fila con rating/estado más completo`);
  if (skippedErr.length) console.log(`   Con error: ${skippedErr.join(' | ')}`);

  if (DRY_RUN || toInsert.length === 0) return { table, imported: 0, failed: 0 };

  let imported = 0;
  let failed = 0;
  const batches = chunk(toInsert, 100);
  for (let i = 0; i < batches.length; i++) {
    try {
      await rest(table, {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(batches[i]),
      });
      imported += batches[i].length;
      process.stdout.write(`   ✔ lote ${i + 1}/${batches.length} (${imported}/${toInsert.length})\r`);
    } catch (e) {
      failed += batches[i].length;
      console.error(`\n   ❌ lote ${i + 1} falló: ${e.message}`);
      hintForAuthError(e);
      break; // si falla un lote por auth, no tiene sentido seguir
    }
  }
  console.log('');
  return { table, imported, failed };
}

async function main() {
  console.log(`WatchLog import${DRY_RUN ? ' (DRY RUN — no escribe nada)' : ''}`);
  console.log(`Proyecto: ${SUPABASE_URL}`);

  const files = resolveBackupFiles();

  // 1. Estados disponibles en la BD
  const statuses = await rest('status?select=id,description');
  const statusByDesc = new Map(statuses.map((s) => [s.description, s.id]));
  console.log(`Estados en BD: ${[...statusByDesc].map(([d, i]) => `${i}=${d}`).join(', ')}`);

  // 2. Qué ya existe (para no duplicar)
  const existing = new Set();
  for (const table of ['movies', 'series']) {
    const rows = await rest(`${table}?select=title,year`);
    for (const r of rows) existing.add(dupKey(table, r.title, r.year));
  }
  console.log(`Filas existentes: ${existing.size}`);

  // 3. Importar
  const results = [];
  results.push(await importTable('movies', files.movies, statusByDesc, existing));
  results.push(await importTable('series', files.series, statusByDesc, existing));

  // 4. Resumen
  console.log('\n================ RESUMEN ================');
  for (const r of results) {
    console.log(` ${r.table}: ${DRY_RUN ? '(dry-run)' : `${r.imported} importadas, ${r.failed} fallidas`}`);
  }
  if (DRY_RUN) console.log('\n Ejecuta sin --dry-run para importar de verdad.');
}

main().catch((e) => {
  console.error('❌ Error fatal:', e.message);
  hintForAuthError(e);
  process.exit(1);
});
