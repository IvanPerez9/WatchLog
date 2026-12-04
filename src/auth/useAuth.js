import { useState, useEffect } from 'react';
import { supabase } from '../api/supabase-client.js';

/**
 * useAuth - Autenticación con Supabase Auth (email + contraseña)
 *
 * Solo login/logout: el registro NO se expone en el frontend
 * (las cuentas se crean desde el dashboard de Supabase).
 *
 * La sesión (JWT firmado por Supabase) vive en localStorage y la adjunta
 * automáticamente el cliente de Supabase. Ningún secreto va en el JavaScript.
 *
 * Contrato de login: devuelve null si todo va bien, o el error.
 */
export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Limpieza: el token del sistema anterior ya no se usa
    localStorage.removeItem('accessToken');

    // Restaurar sesión existente
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    // Escuchar cambios de sesión (login, logout, refresh)
    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => subscription.subscription.unsubscribe();
  }, []);

  const login = async (email, password) => {
    try {
      if (!email || !password) {
        throw new Error('Email y contraseña son obligatorios');
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      return null;
    } catch (error) {
      alert('Error: ' + error.message);
      return error;
    }
  };

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      alert('Error al cerrar sesión: ' + error.message);
    }
  };

  return { user, loading, login, logout };
};
