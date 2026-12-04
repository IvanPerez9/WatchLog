#!/usr/bin/env node
/**
 * Marca películas como Favoritas (status_id = 3) a partir de una lista de títulos.
 *
 * Uso:
 *   node scripts/mark-favorites.mjs            # dry-run: solo muestra qué haría
 *   node scripts/mark-favorites.mjs --apply    # aplica los cambios
 *
 * Coincidencia por niveles:
 *   1) título normalizado (minúsculas, sin tildes ni puntuación)
 *   2) igual pero ignorando texto entre paréntesis  → "Se7en (seven)"
 *   3) contención (títulos largos)                 → "King Arthur" vs "King Arthur: Legend..."
 *   4) distancia de Levenshtein (ratio ≥ 0.88)     → "Inglourious Bastards" vs "Basterds"
 * Si un título casa con varias películas distintas → se marca para REVISIÓN.
 */

import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { getAuthHeaders } from './supabase-auth.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const APPLY = process.argv.includes('--apply');

const FAVORITES = [
  'The Gentlemen', 'Speed', 'Law Abiding Citizen', 'School of Rock', 'The Social Network',
  'Ford v Ferrari', 'The Big Short', 'The Departed', 'Lock, Stock and Two Smoking Barrels',
  'Zodiac', 'The Hateful Eight', 'Once Upon a Time in Hollywood', 'Moneyball', 'Snatch',
  "Ocean's Eleven", 'Knives Out', 'Prisoners', 'Se7en (seven)', 'Saving Mr. Banks',
  'Inside Man', 'King Arthur', 'Source Code', 'Inglourious Bastards', 'District 9',
  'Love & Other Drugs', 'The Italian Job', 'Mad Max: Fury Road', 'The Greatest Showman',
  'Love Actually', 'The Last Samurai', 'Arrival', 'The League of Extraordinary Gentlemen',
  'The First Time', "We're the Millers", 'Big Fish', 'Scott Pilgrim vs. the World',
  'Kill Bill: Vol. 1', 'V for Vendetta', 'About Time', 'The Imitation Game', '2 Guns',
  'The Edge of Seventeen', 'Captain Fantastic', 'Doctor Strange', 'Interstellar',
  'Edge of Tomorrow', 'The Perks of Being a Wallflower',
  'The Hobbit: The Desolation of Smaug', 'The Hobbit: An Unexpected Journey',
  'RockNRolla', "Nick and Norah's Infinite Playlist", 'Timeline', 'Stardust',
  'Star Wars: Episode III - Revenge of the Sith', 'Star Wars: Episode II - Attack of the Clones',
  'The Prestige', 'Harry Potter and the Goblet of Fire', 'The Dark Knight',
  'The Lord of the Rings: The Return of the King', 'Twelve monkeys',
  'The Lord of the Rings: The Two Towers', 'Rocky Balboa', 'Van Helsing', 'Life',
  'Gone girl', 'The Money Pit', 'Predestination', "Molly's Game",
  'Valerian and the City of a Thousand Planets', 'Baby Driver', 'The Nice Guys',
  'The Martian', 'Lone Survivor', 'The game', 'The menu',
];

// ---------------------------------------------------------------------------
// Config (lee .env)
// ---------------------------------------------------------------------------
function loadEnv(path) {
  const env = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}
const env = loadEnv(join(ROOT, '.env'));
const URL_ = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_ANON_KEY;

if (!URL_ || !KEY) {
  console.error('❌ Falta configuración en .env (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)');
  process.exit(1);
}

// JWT para RLS: service role key o login con email/contraseña
// (ver scripts/supabase-auth.mjs; VITE_AUTH_TOKEN ya no existe)
const AUTH_HEADERS = await (async () => {
  try {
    return await getAuthHeaders({ url: URL_, anonKey: KEY, env });
  } catch (e) {
    console.error('❌ ' + e.message);
    process.exit(1);
  }
})();

async function rest(path, options = {}) {
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    ...options,
    headers: {
      ...AUTH_HEADERS,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${path}: ${text}`);
  return text ? JSON.parse(text) : null;
}

// ---------------------------------------------------------------------------
// Normalización y similitud
// ---------------------------------------------------------------------------
const norm = (s) =>
  (s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');

const stripParen = (s) => (s ?? '').replace(/\([^)]*\)/g, ' ');

function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[n];
}

/** Devuelve { matches: [pelicula], tier } o null */
function findMatch(userTitle, dbRows) {
  const u = norm(userTitle);
  const uNoParen = norm(stripParen(userTitle));

  const tiers = [
    (r) => norm(r.title) === u,
    (r) => uNoParen !== u && norm(r.title) === uNoParen,
    (r) =>
      (u.length >= 6 && norm(r.title).includes(u)) ||
      (norm(r.title).length >= 6 && u.includes(norm(r.title))),
    (r) => {
      const d = norm(r.title);
      const max = Math.max(u.length, d.length);
      if (max < 6) return false;
      const ratio = 1 - levenshtein(u, d) / max;
      return ratio >= 0.88;
    },
  ];

  for (let t = 0; t < tiers.length; t++) {
    const matches = dbRows.filter(tiers[t]);
    if (matches.length > 0) return { matches, tier: t + 1 };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const movies = await rest('movies?select=id,title,year,status_id,status(description)&limit=1000');
  console.log(`Películas en la BD: ${movies.length}`);
  console.log(`Títulos a marcar como favoritas: ${FAVORITES.length}\n`);

  const confident = [];
  const ambiguous = [];
  const notFound = [];
  const already = [];
  const seenIds = new Set();

  for (const title of FAVORITES) {
    const res = findMatch(title, movies);
    if (!res) {
      notFound.push(title);
      continue;
    }
    if (res.matches.length > 1) {
      ambiguous.push({ title, candidates: res.matches });
      continue;
    }
    const m = res.matches[0];
    if (seenIds.has(m.id)) {
      ambiguous.push({ title, candidates: res.matches, note: 'ya asignada a otro título de la lista' });
      continue;
    }
    seenIds.add(m.id);
    if (m.status_id === 3) {
      already.push(m);
    } else {
      confident.push({ userTitle: title, movie: m, tier: res.tier });
    }
  }

  // ---- Informe ----
  console.log(`✅ A MARCAR (${confident.length}):`);
  for (const c of confident) {
    const mark = c.tier === 1 ? '' : c.tier === 2 ? '  (paréntesis)' : c.tier === 3 ? '  (contención)' : '  (aproximado)';
    console.log(`   [${String(c.movie.id).padStart(4)}] ${c.movie.title} (${c.movie.year ?? '?'}) — ${c.movie.status.description} → Favorite${mark}`);
  }

  if (already.length) {
    console.log(`\n★ YA ERA FAVORITA (${already.length}): ${already.map((m) => m.title).join(', ')}`);
  }
  if (ambiguous.length) {
    console.log(`\n⚠️  REVISIÓN — varios candidatos (${ambiguous.length}):`);
    for (const a of ambiguous) {
      console.log(`   "${a.title}"${a.note ? ` (${a.note})` : ''} →`);
      for (const c of a.candidates) console.log(`       • [${c.id}] ${c.title} (${c.year ?? '?'}) — ${c.status.description}`);
    }
  }
  if (notFound.length) {
    console.log(`\n❌ NO ENCONTRADAS (${notFound.length}):`);
    console.log('   ' + notFound.join(', '));
  }

  if (!APPLY) {
    console.log('\n(Dry-run. Ejecuta con --apply para guardar los cambios)');
    return;
  }

  // ---- Aplicar ----
  const ids = confident.map((c) => c.movie.id);
  if (ids.length === 0) {
    console.log('\nNada que aplicar.');
    return;
  }
  let updated = 0;
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const rows = await rest(`movies?id=in.(${chunk.join(',')})`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ status_id: 3 }),
    });
    updated += rows.length;
  }
  console.log(`\n✔ ${updated} películas marcadas como Favorite.`);
  console.log('Para revertir (si alguna no debía cambiar):');
  for (const c of confident) {
    console.log(`   UPDATE movies SET status_id = ${c.movie.status_id} WHERE id = ${c.movie.id}; -- ${c.movie.title}`);
  }
}

main().catch((e) => {
  console.error('❌', e.message);
  process.exit(1);
});
