#!/usr/bin/env node
/**
 * Convierte un backup JSON (generado por .github/workflows/backup-database.yml)
 * en un archivo SQL con INSERTs listo para pegar en el SQL Editor de Supabase.
 *
 * Uso:
 *   node scripts/json-to-sql.mjs backup/watchlog-2026-12-16-libros.sql.json
 *   node scripts/json-to-sql.mjs <fichero.json> [--table movies] [--dry-run]
 *
 * La tabla se deduce del nombre del fichero (-peliculas→movies, -series→series,
 * -libros→books) salvo que se pase --table.
 * El SQL se escribe junto al JSON (mismo nombre con extensión .sql) o se
 * imprime con --dry-run.
 */

import { readFileSync, writeFileSync } from 'node:fs';

const TABLE_FROM_NAME = {
  peliculas: 'movies',
  movies: 'movies',
  series: 'series',
  libros: 'books',
  books: 'books',
};

const ALLOWED_TABLES = new Set(['movies', 'series', 'books']);

function parseArgs(argv) {
  const args = { file: null, table: null, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--table') args.table = argv[++i];
    else if (a === '--dry-run') args.dryRun = true;
    else if (!args.file) args.file = a;
  }
  return args;
}

/** Escala un valor JSON a literal SQL. */
function sqlValue(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'`;
  return `'${String(v).replace(/'/g, "''")}'`;
}

const args = parseArgs(process.argv.slice(2));
if (!args.file) {
  console.error('Uso: node scripts/json-to-sql.mjs <backup.json> [--table movies|series|books] [--dry-run]');
  process.exit(1);
}

let table = args.table;
if (!table) {
  const m = args.file.match(/-(peliculas|series|libros|movies|books)\.json$/);
  if (m) table = TABLE_FROM_NAME[m[1]];
}
if (!table || !ALLOWED_TABLES.has(table)) {
  console.error(`No se pudo deducir la tabla de "${args.file}". Pasa --table movies|series|books`);
  process.exit(1);
}

const rows = JSON.parse(readFileSync(args.file, 'utf8'));
if (!Array.isArray(rows)) {
  console.error('El JSON debe ser un array de objetos (una fila por objeto).');
  process.exit(1);
}

const lines = [];
lines.push(`-- Restauración de ${table} desde ${args.file}`);
lines.push(`-- Generado por scripts/json-to-sql.mjs — pegar en el SQL Editor de Supabase`);
lines.push(`-- ${rows.length} fila(s)`);
lines.push('');

if (rows.length > 0) {
  // Un solo INSERT multi-fila; columnas = unión de claves de todas las filas
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const tuples = rows.map(
    (r) => `  (${columns.map((c) => sqlValue(r[c] ?? null)).join(', ')})`
  );
  lines.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES`);
  lines.push(tuples.join(',\n'));
  lines.push('ON CONFLICT (id) DO NOTHING;');
  lines.push('');
}

lines.push(`SELECT count(*) AS total FROM ${table};`);

const sql = lines.join('\n');
if (args.dryRun) {
  process.stdout.write(sql + '\n');
} else {
  const out = args.file.replace(/\.json$/, '.sql');
  writeFileSync(out, sql, 'utf8');
  console.log(`${rows.length} fila(s) de ${table} -> ${out}`);
}
