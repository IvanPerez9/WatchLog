/**
 * Autenticación de los scripts tras la migración a Supabase Auth.
 *
 * El sistema antiguo (header x-auth-token + tabla valid_tokens) ya no existe:
 * el RLS ahora exige un JWT de Supabase Auth (auth.uid()) o la service role key.
 *
 * Dos opciones (lee .env o variables de entorno del sistema):
 *
 *   1) SUPABASE_SERVICE_ROLE_KEY   → recomendado para scripts/CI.
 *      Dashboard → Settings → API → service_role (bypass RLS).
 *      NUNCA la expongas en el frontend ni la subas al repo.
 *
 *   2) VITE_SUPABASE_EMAIL + VITE_SUPABASE_PASSWORD
 *      hace login (password grant) y usa el JWT de esa sesión.
 */

/**
 * Devuelve los headers { apikey, Authorization } para la REST API.
 * @param {{ url: string, anonKey: string, env: Record<string,string> }} opts
 */
export async function getAuthHeaders({ url, anonKey, env }) {
  const serviceRole = env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceRole) {
    return { apikey: anonKey, Authorization: `Bearer ${serviceRole}` };
  }

  const email = env.VITE_SUPABASE_EMAIL;
  const password = env.VITE_SUPABASE_PASSWORD;
  if (email && password) {
    const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: anonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(
        `Login fallido (HTTP ${res.status}): ${body}\n` +
          '     Comprueba VITE_SUPABASE_EMAIL / VITE_SUPABASE_PASSWORD y que ' +
          'el provider Email esté habilitado en Authentication → Providers.'
      );
    }
    const { access_token } = await res.json();
    return { apikey: anonKey, Authorization: `Bearer ${access_token}` };
  }

  throw new Error(
    'Falta autenticación en .env. Añade UNA de estas opciones:\n' +
      '     - SUPABASE_SERVICE_ROLE_KEY=<service_role key>  (recomendado para scripts)\n' +
      '     - VITE_SUPABASE_EMAIL=<tu email> y VITE_SUPABASE_PASSWORD=<tu contraseña>\n' +
      '     (VITE_AUTH_TOKEN ya no existe: el sistema de tokens fue eliminado)'
  );
}
