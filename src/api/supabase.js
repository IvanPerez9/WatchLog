/**
 * Cliente HTTP para Supabase
 * Similar a un @Service o @Repository en Spring Boot
 * 
 * Supabase expone una REST API automática basada en tu schema
 * Es como si tuvieras un CRUD REST generado automáticamente
 */

import config from '../config.js';
import { supabase } from './supabase-client.js';

/**
 * Función auxiliar para hacer fetch a Supabase
 * Maneja headers, autenticación y errores
 *
 * La autenticación es Supabase Auth: si hay sesión, se envía su JWT
 * (Authorization: Bearer <access_token>); si no, la clave anónima.
 * El servidor valida el JWT y aplica las políticas RLS con auth.uid().
 */
const supabaseFetch = async (endpoint, options = {}) => {
  const method = (options.method || 'GET').toUpperCase();
  const isRead = method === 'GET';
  let url = `${config.supabase.url}/rest/v1/${endpoint}`;

  let headers;
  if (isRead) {
    // Las lecturas son públicas: la clave anónima va en la query para que el
    // navegador no tenga que hacer un preflight CORS en cada petición.
    url += `${url.includes('?') ? '&' : '?'}apikey=${encodeURIComponent(config.supabase.anonKey)}`;
    headers = { ...options.headers };
  } else {
    // JWT de la sesión activa (Supabase Auth); sin sesión → clave anónima
    const { data: authData } = await supabase.auth.getSession();
    const bearer = authData.session?.access_token ?? config.supabase.anonKey;

    headers = {
      'apikey': config.supabase.anonKey,
      'Authorization': `Bearer ${bearer}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      ...options.headers,
    };
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('❌ Supabase error:', errorText);
    throw new Error(`Supabase error: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
};

/**
 * API de Movies - CRUD completo
 */
export const moviesApi = {
  /**
   * GET /movies - Listar películas con paginación (sin token requerido)
   */
  getAll: async (page = 0, pageSize = 20, statusId = null) => {
    const from = page * pageSize;

    // Construir query base con JOIN a status (INCLUYE rating, director, genres)
    let query = `movies?select=id,title,year,poster_path,status_id,rating,director,genres,updated_at,status!inner(description)&order=updated_at.desc,id.desc&limit=${pageSize}&offset=${from}`;
    
    // Añadir filtro por status si es necesario
    if (statusId !== null) {
      query += `&status_id=eq.${statusId}`;
    }
    
    try {
      const result = await supabaseFetch(query);

      return result;
    } catch (error) {
      console.error('❌ Error en getAll:', error);
      return [];
    }
  },

  /**
   * GET /movies - Contar total de películas (para paginación)
   * @param {number|null} statusId - Filtrar por estado (null = todos)
   */
  count: async (statusId = null) => {
    let query = 'movies?select=count';
    
    if (statusId !== null) {
      query += `&status_id=eq.${statusId}`;
    }
    
    const result = await supabaseFetch(query, {
      headers: {
        'Prefer': 'count=exact',
      }
    });
    
    return result;
  },

  /**
   * POST /movies - Crear una película
   * @param {Object} movie - {title, year, status_id, poster_path}
   */
  create: async (movie) => {
    return supabaseFetch('movies', {
      method: 'POST',
      body: JSON.stringify(movie),
    });
  },

  /**
   * PATCH /movies?id=eq.{id} - Actualizar una película
   * @param {number} id - ID de la película
   * @param {Object} updates - Campos a actualizar
   */
  update: async (id, updates) => {
    return supabaseFetch(`movies?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  /**
   * DELETE /movies?id=eq.{id} - Eliminar una película
   * @param {number} id - ID de la película
   */
  delete: async (id) => {
    return supabaseFetch(`movies?id=eq.${id}`, {
      method: 'DELETE',
    });
  },
};

/**
 * API de Series - CRUD completo (Phase 3)
 */
export const seriesApi = {
  /**
   * GET /series - Listar series con paginación (sin token requerido)
   */
  getAll: async (page = 0, pageSize = 20, statusId = null) => {
    const from = page * pageSize;

    // Construir query base con JOIN a status (INCLUYE rating, genres)
    let query = `series?select=id,title,year,poster_path,status_id,rating,genres,total_seasons,current_season,updated_at,status!inner(description)&order=updated_at.desc,id.desc&limit=${pageSize}&offset=${from}`;
    
    // Añadir filtro por status si es necesario
    if (statusId !== null) {
      query += `&status_id=eq.${statusId}`;
    }
    
    try {
      const result = await supabaseFetch(query);

      return result;
    } catch (error) {
      console.error('❌ Error en getAll series:', error);
      return [];
    }
  },

  /**
   * GET /series - Contar total de series (para paginación)
   * @param {number|null} statusId - Filtrar por estado (null = todos)
   */
  count: async (statusId = null) => {
    let query = 'series?select=count';
    
    if (statusId !== null) {
      query += `&status_id=eq.${statusId}`;
    }
    
    const result = await supabaseFetch(query, {
      headers: {
        'Prefer': 'count=exact',
      }
    });
    
    return result;
  },

  /**
   * POST /series - Crear una serie
   * @param {Object} series - {title, year, status_id, poster_path, genres, total_seasons}
   */
  create: async (series) => {
    return supabaseFetch('series', {
      method: 'POST',
      body: JSON.stringify(series),
    });
  },

  /**
   * PATCH /series?id=eq.{id} - Actualizar una serie
   * @param {number} id - ID de la serie
   * @param {Object} updates - Campos a actualizar
   */
  update: async (id, updates) => {
    return supabaseFetch(`series?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  /**
   * DELETE /series?id=eq.{id} - Eliminar una serie
   * @param {number} id - ID de la serie
   */
  delete: async (id) => {
    return supabaseFetch(`series?id=eq.${id}`, {
      method: 'DELETE',
    });
  },
};

/**
 * API de Books - CRUD completo (Phase 4)
 */
export const booksApi = {
  /**
   * GET /books - Listar libros con paginación
   */
  getAll: async (page = 0, pageSize = 20, statusId = null) => {
    const from = page * pageSize;

    let query = `books?select=id,title,author,year,isbn,cover_path,status_id,rating,genres,total_pages,updated_at,status!inner(description)&order=updated_at.desc,id.desc&limit=${pageSize}&offset=${from}`;

    if (statusId !== null) {
      query += `&status_id=eq.${statusId}`;
    }

    try {
      const result = await supabaseFetch(query);
      return result;
    } catch (error) {
      console.error('❌ Error en booksApi.getAll:', error);
      return [];
    }
  },

  /**
   * GET /books - Contar total de libros
   */
  count: async (statusId = null) => {
    let query = 'books?select=count';
    if (statusId !== null) {
      query += `&status_id=eq.${statusId}`;
    }
    return supabaseFetch(query, {
      headers: { 'Prefer': 'count=exact' }
    });
  },

  /**
   * POST /books - Crear un libro
   */
  create: async (book) => {
    return supabaseFetch('books', {
      method: 'POST',
      body: JSON.stringify(book),
    });
  },

  /**
   * PATCH /books?id=eq.{id} - Actualizar un libro
   */
  update: async (id, updates) => {
    return supabaseFetch(`books?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  /**
   * DELETE /books?id=eq.{id} - Eliminar un libro
   */
  delete: async (id) => {
    return supabaseFetch(`books?id=eq.${id}`, {
      method: 'DELETE',
    });
  },

  /**
   * GET /books?isbn=eq.{isbn} - Buscar un libro por ISBN en la biblioteca
   */
  searchByIsbn: async (isbn) => {
    const clean = isbn.replace(/[-\s]/g, '');
    try {
      const result = await supabaseFetch(
        `books?isbn=eq.${encodeURIComponent(clean)}&select=id,title,author,year,isbn,cover_path,status_id,rating,genres,total_pages,updated_at,status!inner(description)`
      );
      return result;
    } catch (error) {
      console.error('❌ Error en booksApi.searchByIsbn:', error);
      return [];
    }
  },
};

/**
 * API de Status - Solo lectura
 */
export const statusesApi = {
  /**
   * GET /status - Listar todos los estados
   */
  getAll: async () => {
    return supabaseFetch('status?select=*');
  },
};