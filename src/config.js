/**
 * Vite lee las variables del .env que empiezan con VITE_
 * NOTA: todo lo que empieza por VITE_ es PÚBLICO (va en el JavaScript).
 * Por eso la autenticación es Supabase Auth (JWT del servidor) y no
 * un token incrustado aquí.
 */
const config = {
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL,
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  },
  tmdb: {
    apiKey: import.meta.env.VITE_TMDB_API_KEY,
    baseUrl: 'https://api.themoviedb.org/3',
    imageBaseUrl: 'https://image.tmdb.org/t/p/w500',
  },
};

// Validación: lanzar error si faltan configuraciones críticas
if (!config.supabase.url || !config.supabase.anonKey) {
  throw new Error('Missing Supabase configuration. Check your .env file');
}

if (!config.tmdb.apiKey) {
  throw new Error('Missing TMDB API key. Check your .env file');
}

export default config;