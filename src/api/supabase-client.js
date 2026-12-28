import config from '../config.js';

/**
 * Cliente mínimo de Supabase Auth (REST) — solo sesión email/contraseña.
 * Evita cargar @supabase/supabase-js (realtime, storage, postgrest, etc.)
 * en el bundle inicial; la sesión se guarda con el mismo formato que usa
 * Supabase en localStorage para conservar sesiones existentes.
 */

const projectRef = new URL(config.supabase.url).hostname.split('.')[0];
const STORAGE_KEY = `sb-${projectRef}-auth-token`;
const REFRESH_MARGIN_SECONDS = 10;
const listeners = new Set();
let refreshPromise = null;

const readSession = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    return session?.access_token ? session : null;
  } catch {
    return null;
  }
};

const writeSession = (session) => {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin acceso a localStorage (modo privado estricto): sesión solo en memoria
  }
};

const emit = (event, session) => {
  for (const listener of listeners) {
    try {
      listener(event, session);
    } catch (error) {
      console.error('Auth listener error:', error);
    }
  }
};

const authRequest = async (path, { method = 'POST', headers = {}, body } = {}) => {
  const response = await fetch(`${config.supabase.url}/auth/v1/${path}`, {
    method,
    headers: {
      apikey: config.supabase.anonKey,
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.error_description ||
      data?.msg ||
      data?.message ||
      data?.error ||
      'Authentication request failed';
    throw new Error(message);
  }

  return data;
};

const normalizeSession = (data, previous = null) => ({
  ...(previous || {}),
  ...data,
  user: data.user || previous?.user || null,
  expires_at:
    data.expires_at ||
    (data.expires_in ? Math.floor(Date.now() / 1000) + Number(data.expires_in) : previous?.expires_at),
});

const refreshSession = async (session) => {
  if (!refreshPromise) {
    refreshPromise = authRequest('token?grant_type=refresh_token', {
      body: { refresh_token: session.refresh_token },
    })
      .then((data) => {
        const next = normalizeSession(data, session);
        writeSession(next);
        emit('TOKEN_REFRESHED', next);
        return next;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

const getSession = async () => {
  let session = readSession();
  if (!session) return { data: { session: null }, error: null };

  const now = Math.floor(Date.now() / 1000);
  if (session.expires_at && session.expires_at - REFRESH_MARGIN_SECONDS <= now) {
    if (!session.refresh_token) {
      writeSession(null);
      emit('SIGNED_OUT', null);
      return { data: { session: null }, error: null };
    }
    try {
      session = await refreshSession(session);
    } catch {
      writeSession(null);
      emit('SIGNED_OUT', null);
      return { data: { session: null }, error: null };
    }
  }

  return { data: { session }, error: null };
};

const signInWithPassword = async ({ email, password }) => {
  try {
    const data = await authRequest('token?grant_type=password', {
      body: { email, password },
    });
    const session = normalizeSession(data);
    writeSession(session);
    emit('SIGNED_IN', session);
    return { data: { user: session.user, session }, error: null };
  } catch (error) {
    return { data: { user: null, session: null }, error };
  }
};

const signOut = async () => {
  const session = readSession();
  if (session?.access_token) {
    try {
      await authRequest('logout?scope=global', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
    } catch (error) {
      // Si el token ya no es válido, cerramos la sesión local igualmente
      console.warn('Supabase sign out:', error.message);
    }
  }
  writeSession(null);
  emit('SIGNED_OUT', null);
  return { error: null };
};

export const supabase = {
  auth: {
    getSession,
    signInWithPassword,
    signOut,
    onAuthStateChange: (callback) => {
      listeners.add(callback);
      return {
        data: {
          subscription: {
            unsubscribe: () => listeners.delete(callback),
          },
        },
      };
    },
  },
};
