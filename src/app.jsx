/**
 * Componente principal App
 * Orquesta toda la aplicación
 * Similar a un @Controller o clase Main en Spring
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Film, Tv, BookOpen, X } from 'lucide-react';
import { moviesApi, seriesApi, booksApi, statusesApi } from './api/supabase.js';
import { googleBooksApi } from './api/googlebooks.js';
import { tmdbApi } from './api/tmdb.js';
import MovieCard from './components/movies/MovieCard.jsx';
import { SeriesCard } from './components/series/SeriesCard.jsx';
import BookCard from './components/books/BookCard.jsx';
import AddItemForm from './components/shared/AddItemForm.jsx';
import Filters from './components/shared/Filters.jsx';
import Stats from './components/shared/Stats.jsx';
import Export from './components/shared/Export.jsx';
import LoginModal from './components/auth/LoginModal.jsx';
import { useAuth } from './auth/useAuth.js';
import { BUTTON_STYLES } from './styles/buttonStyles.js';
import { SORT_OPTIONS, DEFAULT_SORT, applySort } from './utils/sortUtils.js';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';

const App = () => {
  // Get current page from URL params
  const searchParams = new URLSearchParams(window.location.search);
  const pageFromURL = parseInt(searchParams.get('page') || '0');
  
  // Global application state
  const [movies, setMovies] = useState([]);  // Movies on current page (20)
  const [allMovies, setAllMovies] = useState([]);  // All movies (for search and stats)
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState(() => {
    return localStorage.getItem('watchlog_filterStatus') || 'all';
  });
  const [minRating, setMinRating] = useState(() => {
    return parseInt(localStorage.getItem('watchlog_minRating') || '0');
  });
  
  // Pagination state
  const [currentPage, setCurrentPageInternal] = useState(pageFromURL);
  const [totalMovies, setTotalMovies] = useState(0);
  const pageSize = 20;

  // Wrapper function to update page and URL
  const setCurrentPage = (newPage) => {
    setCurrentPageInternal(newPage);
    const url = new URL(window.location);
    url.searchParams.set('page', newPage);
    window.history.replaceState({}, '', url);
  };

  // Auth (Supabase Auth: email + contraseña, sin secretos en el JS)
  const { user, login, logout } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showAddMovieModal, setShowAddMovieModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [shouldOpenAddMovieAfterLogin, setShouldOpenAddMovieAfterLogin] = useState(false);
  const [fillingTMDB, setFillingTMDB] = useState(false);
  const [tmdbFillStatus, setTMDBFillStatus] = useState('');
  const [fillingIsbn, setFillingIsbn] = useState(false);
  const [isbnFillStatus, setIsbnFillStatus] = useState('');
  
  // Genre filter
  const [genres, setGenres] = useState([]);
  const [selectedGenre, setSelectedGenre] = useState(() => {
    const saved = localStorage.getItem('watchlog_selectedGenre');
    return saved || null;
  });

  // Series state (Phase 3)
  const [viewMode, setViewMode] = useState(() => {
    // Cargar viewMode del localStorage al inicializar
    const savedViewMode = localStorage.getItem('watchlog_viewMode');
    return savedViewMode || 'movies';
  });
  const [series, setSeries] = useState([]);
  const [allSeries, setAllSeries] = useState([]);
  const [totalSeries, setTotalSeries] = useState(0);

  // Books state (Phase 4)
  const [bookStatuses, setBookStatuses] = useState([]);
  const [books, setBooks] = useState([]);
  const [allBooks, setAllBooks] = useState([]);
  const [totalBooks, setTotalBooks] = useState(0);

  // Orden de la lista: una preferencia por pestaña, persistida en localStorage
  const [sorts, setSorts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('watchlog_sorts')) || {};
    } catch {
      return {};
    }
  });
  const sortBy = sorts[viewMode] || DEFAULT_SORT;

  const handleSortChange = (value) => {
    setSorts((prev) => {
      const next = { ...prev, [viewMode]: value };
      localStorage.setItem('watchlog_sorts', JSON.stringify(next));
      return next;
    });
    setCurrentPage(0);
  };

  // La biblioteca entera se carga de golpe y se filtra/pagina en el
  // navegador, así que basta con ordenar aquí: el .filter() de más abajo
  // conserva el orden y por lo tanto también lo tendrán Export y Stats.
  const sortedMovies = useMemo(
    () => applySort(allMovies, sorts.movies || DEFAULT_SORT),
    [allMovies, sorts.movies]
  );
  const sortedSeries = useMemo(
    () => applySort(allSeries, sorts.series || DEFAULT_SORT),
    [allSeries, sorts.series]
  );
  const sortedBooks = useMemo(
    () => applySort(allBooks, sorts.books || DEFAULT_SORT),
    [allBooks, sorts.books]
  );

  /**
   * Cargar datos iniciales
   * Lectura abierta: las políticas RLS permiten SELECT sin sesión,
   * así que la app se puede navegar sin loguearse.
   * Se vuelve a cargar al cambiar de sesión por robustez: si la carga
   * anónima falló (o todavía no están aplicadas las políticas de lectura
   * pública de SUPABASE_SETUP.sql), entrar de nuevo reintenta la petición.
   */
  useEffect(() => {
    loadInitialData();
  }, [user?.id]);

  // Guardar viewMode en localStorage cuando cambia
  useEffect(() => {
    localStorage.setItem('watchlog_viewMode', viewMode);
    setCurrentPage(0);
  }, [viewMode]);

  // Título de la pestaña: sigue la pestaña activa (Movies · Ivan's WatchLog)
  useEffect(() => {
    const label = { movies: 'Movies', series: 'Series', books: 'Books' }[viewMode] || 'WatchLog';
    document.title = `${label} · Ivan's WatchLog`;
  }, [viewMode]);

  // Guardar filtros en localStorage cuando cambian
  useEffect(() => {
    localStorage.setItem('watchlog_filterStatus', filterStatus);
  }, [filterStatus]);

  useEffect(() => {
    localStorage.setItem('watchlog_minRating', minRating.toString());
  }, [minRating]);

  useEffect(() => {
    localStorage.setItem('watchlog_selectedGenre', selectedGenre || '');
  }, [selectedGenre]);

  // Debounce search term to avoid filtering on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchTerm(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Recargar películas/series/libros cuando cambia la página, el filtro o el modo de vista
  useEffect(() => {
    if (statuses.length > 0) {
      if (viewMode === 'movies') {
        loadMovies();
        loadAllMovies();
      } else if (viewMode === 'series') {
        loadSeries();
        loadAllSeries();
      } else {
        loadBooks();
        loadAllBooks();
      }
    }
  }, [currentPage, filterStatus, viewMode]);

  /**
   * Cargar series desde Supabase con paginación
   */
  const loadSeries = async () => {
    try {
      setLoading(true);
      
      const statusId = filterStatus === 'all' ? null : parseInt(filterStatus);
      const data = await seriesApi.getAll(currentPage, pageSize, statusId);
      
      setSeries(data || []);
      
      // Obtener el total real de series
      await loadSeriesTotalCount(statusId);
    } catch (error) {
      console.error('Error loading series:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Cargar TODAS las series sin paginación (para búsqueda y stats)
   */
  const loadAllSeries = async () => {
    try {
      // Cargar TODAS sin paginación y sin filtro de status
      const data = await seriesApi.getAll(0, 10000, null);
      setAllSeries(data || []);
    } catch (error) {
      console.error('Error loading all series:', error);
    }
  };

  /**
   * Obtener total de series (para calcular páginas)
   */
  const loadSeriesTotalCount = async (statusId = null) => {
    try {
      const data = await seriesApi.count(statusId);
      const count = data?.[0]?.count ?? 0;
      setTotalSeries(count);
    } catch (error) {
      console.error('Error loading total series count:', error);
    }
  };

  // ─── BOOKS LOADERS ────────────────────────────────────────────────────────

  /**
   * Cargar libros desde Supabase con paginación
   */
  const loadBooks = async () => {
    try {
      setLoading(true);
      const statusId = filterStatus === 'all' ? null : parseInt(filterStatus);
      const data = await booksApi.getAll(currentPage, pageSize, statusId);
      setBooks(data || []);
      await loadBooksTotalCount(statusId);
    } catch (error) {
      console.error('Error loading books:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Cargar TODOS los libros sin paginación (para búsqueda y stats)
   */
  const loadAllBooks = async () => {
    try {
      const data = await booksApi.getAll(0, 10000, null);
      setAllBooks(data || []);
    } catch (error) {
      console.error('Error loading all books:', error);
    }
  };

  /**
   * Obtener total de libros (para paginación)
   */
  const loadBooksTotalCount = async (statusId = null) => {
    try {
      const data = await booksApi.count(statusId);
      const count = data?.[0]?.count ?? 0;
      setTotalBooks(count);
    } catch (error) {
      console.error('Error loading total books count:', error);
    }
  };

  /**
   * Cargar datos iniciales (estados, géneros y películas/series)
   */
  const loadInitialData = async () => {
    try {
      setLoading(true);
      await loadStatuses();
      await loadGenres();
      
      if (viewMode === 'movies') {
        await loadMovies();
        loadAllMovies();
      } else if (viewMode === 'series') {
        await loadSeries();
        loadAllSeries();
      } else {
        await loadBooks();
        loadAllBooks();
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
      alert('Error loading data. Check the console.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Cargar géneros desde TMDB
   */
  const loadGenres = async () => {
    const data = await tmdbApi.getGenreList();
    setGenres(data || []);
  };

  /**
   * Manejar login con Supabase Auth desde el modal
   * (solo login: el registro se hace desde el dashboard de Supabase)
   * @param {string} email
   * @param {string} password
   */
  const handleLoginModal = async (email, password) => {
    const error = await login(email, password);
    if (error) return; // useAuth ya muestra el error

    setShowLoginModal(false);
    // Ejecutar la acción pendiente si existe
    if (pendingAction) {
      setTimeout(() => {
        pendingAction();
        setPendingAction(null);
      }, 50);
    }
    // Abrir modal de Add Movie si fue el trigger
    if (shouldOpenAddMovieAfterLogin) {
      setTimeout(() => {
        setShowAddMovieModal(true);
        setShouldOpenAddMovieAfterLogin(false);
      }, 50);
    }
  };

  /**
   * Verificar autenticación antes de hacer acciones
   */
  const requireAuth = (action) => {
    if (!user) {
      setPendingAction(() => action);
      setShowLoginModal(true);
      return false;
    }
    return true;
  };

  /**
   * Cargar estados desde Supabase
   * - statuses: para películas y series (excluye Reading/Read)
   * - bookStatuses: para libros (excluye Watched/Watching)
   */
  const loadStatuses = async () => {
    const data = await statusesApi.getAll();
    // Estados para películas/series: excluir los exclusivos de libros
    const filteredStatuses = data?.filter(status =>
      !['Reading', 'Read'].includes(status.description)
    ) || [];
    setStatuses(filteredStatuses);
    // Estados para libros: excluir los exclusivos de películas/series
    const filteredBookStatuses = data?.filter(status =>
      !['Watched', 'Watching', 'Seen'].includes(status.description)
    ) || [];
    setBookStatuses(filteredBookStatuses);
  };

  /**
   * Cargar películas desde Supabase con paginación (para mostrar 20 por página)
   */
  const loadMovies = async () => {
    try {
      setLoading(true);
      
      const statusId = filterStatus === 'all' ? null : parseInt(filterStatus);
      const data = await moviesApi.getAll(currentPage, pageSize, statusId);
      
      setMovies(data || []);
      
      // Obtener el total real de películas
      await loadTotalCount(statusId);
    } catch (error) {
      console.error('Error loading movies:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Cargar TODAS las películas sin paginación (para búsqueda y stats)
   */
  const loadAllMovies = async () => {
    try {
      // Cargar TODAS sin paginación y sin filtro de status
      const data = await moviesApi.getAll(0, 10000, null);
      setAllMovies(data || []);
    } catch (error) {
      console.error('Error loading all movies:', error);
    }
  };

  /**
   * Obtener total de películas (para calcular páginas)
   */
  const loadTotalCount = async (statusId = null) => {
    try {
      const data = await moviesApi.count(statusId);
      const count = data?.[0]?.count ?? 0;
      setTotalMovies(count);
    } catch (error) {
      console.error('Error loading total count:', error);
    }
  };

  /**
   * Search and fill missing TMDB data (posters/year/director/genres) asynchronously in the background
   */
  const fillMissingTMDBData = async (moviesToProcess) => {
    setFillingTMDB(true);
    setTMDBFillStatus('Preparing search...');
    
    const moviesWithMissingData = moviesToProcess
      .filter((m) => !m.poster_path || !m.year || !m.director || !m.genres)
      .sort((a, b) => b.id - a.id);
    
    if (moviesWithMissingData.length === 0) {
      setTMDBFillStatus('✅ All information is complete');
      setFillingTMDB(false);
      return;
    }

    setTMDBFillStatus(`🎬 Found ${moviesWithMissingData.length} incomplete movies. Starting search...`);

    let updated = 0;
    for (const movie of moviesWithMissingData) {
      try {
        setTMDBFillStatus(`⏳ Fetching info: ${movie.title}...`);
        
        const tmdbData = await tmdbApi.searchMovie(movie.title);

        if (tmdbData?.poster_path || tmdbData?.year || tmdbData?.director || tmdbData?.genres) {
          const updates = {};
          
          if (tmdbData.poster_path) {
            updates.poster_path = tmdbData.poster_path;
          }
          
          if (tmdbData.year && !movie.year) {
            updates.year = tmdbData.year;
          }

          if (tmdbData.director && !movie.director) {
            updates.director = tmdbData.director;
          }

          if (tmdbData.genres && !movie.genres) {
            updates.genres = JSON.stringify(tmdbData.genres);
          }
          
          if (Object.keys(updates).length > 0) {
            await moviesApi.update(movie.id, updates);
            updated++;
            setTMDBFillStatus(`✅ ${updated}/${moviesWithMissingData.length} movies updated`);
          }
        } else {
          setTMDBFillStatus(`⚠️ No info found: ${movie.title}`);
        }

        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`Error processing ${movie.title}:`, error);
        setTMDBFillStatus(`❌ Error on: ${movie.title}`);
      }
    }

    setTMDBFillStatus(`🎉 Done! ${updated} movies updated`);
    await loadAllMovies();
    setFillingTMDB(false);
  };

  /**
   * Busca y rellena ISBNs que faltan en libros ya guardados usando Google Books
   */
  const fillMissingIsbnData = async (booksToProcess) => {
    setFillingIsbn(true);
    setIsbnFillStatus('Preparing search...');

    const booksWithoutIsbn = booksToProcess.filter(b => !b.isbn);

    if (booksWithoutIsbn.length === 0) {
      setIsbnFillStatus('✅ All books already have an ISBN');
      setFillingIsbn(false);
      return;
    }

    setIsbnFillStatus(`📚 ${booksWithoutIsbn.length} books without ISBN. Starting search...`);

    let updated = 0;
    for (const book of booksWithoutIsbn) {
      try {
        setIsbnFillStatus(`⏳ Looking up ISBN: ${book.title}...`);

        const results = await googleBooksApi.searchByTitle(book.title, 5);

        // Try to match by author first for better accuracy
        const match =
          results.find(r =>
            r.isbn &&
            book.author &&
            r.author &&
            r.author.toLowerCase().includes(book.author.toLowerCase().split(' ')[0])
          ) || results.find(r => r.isbn);

        if (match?.isbn) {
          await booksApi.update(book.id, { isbn: match.isbn });
          updated++;
          setIsbnFillStatus(`✅ ${updated}/${booksWithoutIsbn.length} ISBNs updated`);
        } else {
          setIsbnFillStatus(`⚠️ No ISBN found: ${book.title}`);
        }

        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`Error processing ${book.title}:`, error);
        setIsbnFillStatus(`❌ Error on: ${book.title}`);
      }
    }

    setIsbnFillStatus(`🎉 Done! ${updated} ISBNs updated`);
    await loadAllBooks();
    setFillingIsbn(false);
  };

  /**
   * Añadir una nueva película - versión INTERNA (sin verificación de auth)
   * Muestra la película al instante y busca poster/año/director/géneros en background
   */
  const _addMovie = async (title) => {
    try {
      const pendingStatus = statuses.find((s) => s.description === 'Pending');
      
      // Crear película temporal con ID negativo (para diferenciarla)
      const tempId = -Date.now();
      const tempMovie = {
        id: tempId,
        title: title,
        year: null,
        poster_path: null,
        director: null,
        genres: null,
        status_id: pendingStatus?.id || 1,
        created_at: new Date().toISOString(),
      };
      
      // Añadir al instante a la UI
      setAllMovies((prev) => [tempMovie, ...prev]);
      
      // Buscar en TMDB en background (obtiene año, poster, director, géneros)
      const tmdbData = await tmdbApi.searchMovie(title);
      
      // Actualizar la película temporal con datos de TMDB
      setAllMovies((prev) =>
        prev.map((m) =>
          m.id === tempId
            ? {
                ...m,
                year: tmdbData?.year || null,
                poster_path: tmdbData?.poster_path || null,
                director: tmdbData?.director || null,
                genres: tmdbData?.genres ? JSON.stringify(tmdbData.genres) : null,
              }
            : m
        )
      );
      
      // Crear en la BD con todos los datos
      const createdMovie = await moviesApi.create({
        title: title,
        year: tmdbData?.year || null,
        poster_path: tmdbData?.poster_path || null,
        director: tmdbData?.director || null,
        genres: tmdbData?.genres ? JSON.stringify(tmdbData.genres) : null,
        status_id: pendingStatus?.id || 1,
      });
      
      // Reemplazar película temporal con la real (con ID real)
      setAllMovies((prev) =>
        prev.map((m) => (m.id === tempId ? createdMovie : m))
      );
      
      // Resetear página y búsqueda DESPUÉS de crear
      setCurrentPage(0);
      setSearchTerm('');
      
      // Refresco de sincronización después de 500ms
      setTimeout(() => {
        loadAllMovies();
      }, 500);
    } catch (error) {
      console.error('Error adding movie:', error);
      alert('Error adding movie');
    }
  };

  /**
   * Añadir película - versión PÚBLICA (con verificación de auth)
   */
  const handleAddMovie = async (title) => {
    if (!requireAuth(() => _addMovie(title))) return;
    await _addMovie(title);
  };

  /**
   * Actualizar estado - versión INTERNA (sin verificación de auth)
   */
  const _changeStatus = async (movieId, newStatusId) => {
    // Guardar estados anteriores por si acaso falla
    const oldAllMovies = allMovies;
    const oldMovies = movies;
    
    try {
      // Actualizar inmediatamente en allMovies (para stats)
      setAllMovies((prev) =>
        prev.map((m) =>
          m.id === movieId ? { ...m, status_id: newStatusId } : m
        )
      );
      
      // Actualizar inmediatamente en movies (para la página actual)
      setMovies((prev) =>
        prev.map((m) =>
          m.id === movieId ? { ...m, status_id: newStatusId } : m
        )
      );
      
      // Hacer la petición en background (sin await)
      moviesApi.update(movieId, { status_id: newStatusId })
        .catch((error) => {
          console.error('Error updating movie:', error);
          // Revertir cambios si falla
          setAllMovies(oldAllMovies);
          setMovies(oldMovies);
          alert('Error updating movie. Change reverted.');
        });
    } catch (error) {
      console.error('Error updating movie:', error);
      alert('Error updating movie');
    }
  };

  /**
   * Actualizar estado - versión PÚBLICA (con verificación de auth)
   */
  const handleStatusChange = async (movieId, newStatusId) => {
    if (!requireAuth(() => _changeStatus(movieId, newStatusId))) return;
    await _changeStatus(movieId, newStatusId);
  };

  /**
   * Actualizar rating - versión INTERNA (sin verificación de auth)
   */
  const _updateRating = async (movieId, newRating) => {
    // Guardar estado anterior
    const oldAllMovies = allMovies;
    const oldMovies = movies;
    
    try {
      // Actualizar inmediatamente
      setAllMovies((prev) =>
        prev.map((m) =>
          m.id === movieId ? { ...m, rating: newRating } : m
        )
      );
      
      setMovies((prev) =>
        prev.map((m) =>
          m.id === movieId ? { ...m, rating: newRating } : m
        )
      );
      
      // Hacer la petición en background
      moviesApi.update(movieId, { rating: newRating })
        .catch((error) => {
          console.error('Error updating rating:', error);
          // Revertir cambios si falla
          setAllMovies(oldAllMovies);
          setMovies(oldMovies);
        });
    } catch (error) {
      console.error('Error updating rating:', error);
    }
  };

  /**
   * Actualizar rating - versión PÚBLICA (con verificación de auth)
   */
  const handleRatingChange = async (movieId, newRating) => {
    if (!requireAuth(() => _updateRating(movieId, newRating))) return;
    await _updateRating(movieId, newRating);
  };

  /**
   * Actualizar rating de serie - versión INTERNA (sin verificación de auth)
   */
  const _updateSeriesRating = async (seriesId, newRating) => {
    // Guardar estado anterior
    const oldAllSeries = allSeries;
    const oldSeries = series;
    
    try {
      // Actualizar inmediatamente
      setAllSeries((prev) =>
        prev.map((s) =>
          s.id === seriesId ? { ...s, rating: newRating } : s
        )
      );
      
      setSeries((prev) =>
        prev.map((s) =>
          s.id === seriesId ? { ...s, rating: newRating } : s
        )
      );
      
      // Hacer la petición en background
      seriesApi.update(seriesId, { rating: newRating })
        .catch((error) => {
          console.error('Error updating series rating:', error);
          // Revertir cambios si falla
          setAllSeries(oldAllSeries);
          setSeries(oldSeries);
        });
    } catch (error) {
      console.error('Error updating series rating:', error);
    }
  };

  /**
   * Actualizar rating de serie - versión PÚBLICA (con verificación de auth)
   */
  const handleSeriesRatingChange = async (seriesId, newRating) => {
    if (!requireAuth(() => _updateSeriesRating(seriesId, newRating))) return;
    await _updateSeriesRating(seriesId, newRating);
  };

  /**
   * Eliminar película - versión INTERNA (sin verificación de auth)
   */
  const _deleteMovie = async (movieId) => {
    if (!confirm('Delete this movie?')) return;

    // Guardar estados anteriores por si acaso falla
    const oldAllMovies = allMovies;
    const oldMovies = movies;

    try {
      // Eliminar inmediatamente de allMovies
      setAllMovies((prev) => prev.filter((m) => m.id !== movieId));
      
      // Eliminar inmediatamente de movies
      setMovies((prev) => prev.filter((m) => m.id !== movieId));
      
      // Hacer la petición en background (sin await)
      moviesApi.delete(movieId)
        .catch((error) => {
          console.error('Error deleting movie:', error);
          // Revertir cambios si falla
          setAllMovies(oldAllMovies);
          setMovies(oldMovies);
          alert('Error deleting movie. Change reverted.');
        });
    } catch (error) {
      console.error('Error deleting movie:', error);
      alert('Error deleting movie');
    }
  };

  /**
   * Eliminar película - versión PÚBLICA (con verificación de auth)
   */
  const handleDelete = async (movieId) => {
    if (!requireAuth(() => _deleteMovie(movieId))) return;
    await _deleteMovie(movieId);
  };

  /**
   * Añadir una nueva serie - versión INTERNA (sin verificación de auth)
   */
  const _addSeries = async (title) => {
    try {
      const pendingStatus = statuses.find((s) => s.description === 'Pending');
      
      // Crear serie temporal con ID negativo
      const tempId = -Date.now();
      const tempSeries = {
        id: tempId,
        title: title,
        year: null,
        poster_path: null,
        genres: null,
        total_seasons: null,
        current_season: 1,
        status_id: pendingStatus?.id || 1,
        created_at: new Date().toISOString(),
      };
      
      // Añadir al instante a la UI
      setAllSeries((prev) => [tempSeries, ...prev]);
      
      // Buscar en TMDB en background
      let tmdbData = {};
      try {
        tmdbData = await tmdbApi.searchSeries(title);
      } catch (tmdbError) {
        console.warn('TMDB search failed for series:', tmdbError);
      }
      
      // Actualizar la serie temporal con datos de TMDB
      setAllSeries((prev) =>
        prev.map((s) =>
          s.id === tempId
            ? {
                ...s,
                year: tmdbData?.year || null,
                poster_path: tmdbData?.poster_path || null,
                genres: tmdbData?.genres ? JSON.stringify(tmdbData.genres) : null,
                total_seasons: tmdbData?.total_seasons || null,
              }
            : s
        )
      );
      
      // Crear en la BD con todos los datos
      const createdSeries = await seriesApi.create({
        title: title,
        year: tmdbData?.year || null,
        poster_path: tmdbData?.poster_path || null,
        genres: tmdbData?.genres ? JSON.stringify(tmdbData.genres) : null,
        total_seasons: tmdbData?.total_seasons || null,
        current_season: 1,
        status_id: pendingStatus?.id || 1,
      });
      
      // Reemplazar serie temporal con la real
      setAllSeries((prev) =>
        prev.map((s) => (s.id === tempId ? createdSeries : s))
      );
      
      // Resetear página y búsqueda
      setCurrentPage(0);
      setSearchTerm('');
      
      // Refresco de sincronización
      setTimeout(() => {
        loadAllSeries();
      }, 500);
    } catch (error) {
      console.error('Error adding series:', error);
      alert('Error adding series');
    }
  };

  /**
   * Añadir serie - versión PÚBLICA (con verificación de auth)
   */
  const handleAddSeries = async (title) => {
    if (!requireAuth(() => _addSeries(title))) return;
    await _addSeries(title);
  };

  /**
   * Actualizar serie - versión INTERNA
   */
  const _updateSeries = async (seriesId, updates) => {
    const oldAllSeries = allSeries;
    const oldSeries = series;
    
    try {
      // Actualizar inmediatamente
      setAllSeries((prev) =>
        prev.map((s) =>
          s.id === seriesId ? { ...s, ...updates } : s
        )
      );
      
      setSeries((prev) =>
        prev.map((s) =>
          s.id === seriesId ? { ...s, ...updates } : s
        )
      );
      
      // Hacer la petición en background
      seriesApi.update(seriesId, updates)
        .catch((error) => {
          console.error('Error updating series:', error);
          setAllSeries(oldAllSeries);
          setSeries(oldSeries);
        });
    } catch (error) {
      console.error('Error updating series:', error);
    }
  };

  /**
   * Eliminar serie - versión INTERNA
   */
  const _deleteSeries = async (seriesId) => {
    if (!confirm('Delete this series?')) return;

    const oldAllSeries = allSeries;
    const oldSeries = series;

    try {
      setAllSeries((prev) => prev.filter((s) => s.id !== seriesId));
      setSeries((prev) => prev.filter((s) => s.id !== seriesId));
      
      seriesApi.delete(seriesId)
        .catch((error) => {
          console.error('Error deleting series:', error);
          setAllSeries(oldAllSeries);
          setSeries(oldSeries);
          alert('Error deleting series. Change reverted.');
        });
    } catch (error) {
      console.error('Error deleting series:', error);
      alert('Error deleting series');
    }
  };

  /**
   * Cambiar estado de serie - versión INTERNA
   */
  const _changeSeriesStatus = async (seriesId, newStatusId) => {
    const oldAllSeries = allSeries;
    const oldSeries = series;
    
    try {
      setAllSeries((prev) =>
        prev.map((s) =>
          s.id === seriesId ? { ...s, status_id: newStatusId } : s
        )
      );
      
      setSeries((prev) =>
        prev.map((s) =>
          s.id === seriesId ? { ...s, status_id: newStatusId } : s
        )
      );
      
      seriesApi.update(seriesId, { status_id: newStatusId })
        .catch((error) => {
          console.error('Error updating series status:', error);
          setAllSeries(oldAllSeries);
          setSeries(oldSeries);
        });
    } catch (error) {
      console.error('Error updating series status:', error);
    }
  };

  const handleSeriesStatusChange = async (seriesId, newStatusId) => {
    if (!requireAuth(() => _changeSeriesStatus(seriesId, newStatusId))) return;
    await _changeSeriesStatus(seriesId, newStatusId);
  };

  const handleSeriesDelete = async (seriesId) => {
    if (!requireAuth(() => _deleteSeries(seriesId))) return;
    await _deleteSeries(seriesId);
  };

  const handleSeriesUpdate = async (seriesId, updates) => {
    if (!requireAuth(() => _updateSeries(seriesId, updates))) return;
    await _updateSeries(seriesId, updates);
  };

  // ─── BOOKS CRUD ───────────────────────────────────────────────────────────

  /**
   * Añadir libro - versión INTERNA
   * Crea entrada temporal, busca en Open Library en background
   */
  const _addBook = async (title) => {
    try {
      const pendingStatus = bookStatuses.find((s) => s.description === 'Pending');

      const tempId = -Date.now();
      const tempBook = {
        id: tempId,
        title: title,
        author: null,
        year: null,
        cover_path: null,
        genres: null,
        pages: null,
        status_id: pendingStatus?.id || bookStatuses[0]?.id || 1,
        created_at: new Date().toISOString(),
      };

      setAllBooks((prev) => [tempBook, ...prev]);

      // Buscar en Google Books en background
      let bookData = {};
      try {
        bookData = (await googleBooksApi.searchByTitle(title))?.[0] || {};
      } catch (err) {
        console.warn('Google Books search failed:', err);
      }

      // Actualizar entrada temporal con datos encontrados
      setAllBooks((prev) =>
        prev.map((b) =>
          b.id === tempId
            ? {
                ...b,
                author: bookData.author || null,
                year: bookData.year || null,
                cover_path: bookData.cover_path || null,
                genres: bookData.genres || null,
                total_pages: bookData.total_pages || null,
              }
            : b
        )
      );

      // Guardar en BD - author es NOT NULL en Supabase
      const createdBook = await booksApi.create({
        title: title,
        author: bookData.author || 'Desconocido',
        year: bookData.year || null,
        cover_path: bookData.cover_path || null,
        genres: bookData.genres || null,
        total_pages: bookData.total_pages || null,
        status_id: pendingStatus?.id || bookStatuses[0]?.id || 1,
      });

      setAllBooks((prev) =>
        prev.map((b) => (b.id === tempId ? createdBook[0] || createdBook : b))
      );

      setCurrentPage(0);
      setSearchTerm('');

      setTimeout(() => { loadAllBooks(); }, 500);
    } catch (error) {
      console.error('Error adding book:', error);
      alert('Error adding book');
    }
  };

  const handleAddBook = async (title) => {
    if (!requireAuth(() => _addBook(title))) return;
    await _addBook(title);
  };

  /**
   * Cambiar estado de libro - versión INTERNA
   */
  const _changeBookStatus = async (bookId, newStatusId) => {
    const oldAllBooks = allBooks;
    const oldBooks = books;
    try {
      setAllBooks((prev) =>
        prev.map((b) => b.id === bookId ? { ...b, status_id: newStatusId } : b)
      );
      setBooks((prev) =>
        prev.map((b) => b.id === bookId ? { ...b, status_id: newStatusId } : b)
      );
      booksApi.update(bookId, { status_id: newStatusId })
        .catch((error) => {
          console.error('Error updating book status:', error);
          setAllBooks(oldAllBooks);
          setBooks(oldBooks);
        });
    } catch (error) {
      console.error('Error updating book status:', error);
    }
  };

  const handleBookStatusChange = async (bookId, newStatusId) => {
    if (!requireAuth(() => _changeBookStatus(bookId, newStatusId))) return;
    await _changeBookStatus(bookId, newStatusId);
  };

  /**
   * Actualizar rating de libro - versión INTERNA
   */
  const _updateBookRating = async (bookId, newRating) => {
    const oldAllBooks = allBooks;
    const oldBooks = books;
    try {
      setAllBooks((prev) =>
        prev.map((b) => b.id === bookId ? { ...b, rating: newRating } : b)
      );
      setBooks((prev) =>
        prev.map((b) => b.id === bookId ? { ...b, rating: newRating } : b)
      );
      booksApi.update(bookId, { rating: newRating })
        .catch((error) => {
          console.error('Error updating book rating:', error);
          setAllBooks(oldAllBooks);
          setBooks(oldBooks);
        });
    } catch (error) {
      console.error('Error updating book rating:', error);
    }
  };

  const handleBookRatingChange = async (bookId, newRating) => {
    if (!requireAuth(() => _updateBookRating(bookId, newRating))) return;
    await _updateBookRating(bookId, newRating);
  };

  /**
   * Eliminar libro - versión INTERNA
   */
  const _deleteBook = async (bookId) => {
    if (!confirm('Delete this book?')) return;
    const oldAllBooks = allBooks;
    const oldBooks = books;
    try {
      setAllBooks((prev) => prev.filter((b) => b.id !== bookId));
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
      booksApi.delete(bookId)
        .catch((error) => {
          console.error('Error deleting book:', error);
          setAllBooks(oldAllBooks);
          setBooks(oldBooks);
          alert('Error deleting book. Change reverted.');
        });
    } catch (error) {
      console.error('Error deleting book:', error);
      alert('Error deleting book');
    }
  };

  const handleDeleteBook = async (bookId) => {
    if (!requireAuth(() => _deleteBook(bookId))) return;
    await _deleteBook(bookId);
  };

  /**
   * Filtrar series según búsqueda, rating y género
   */
  const searchedSeries = sortedSeries.filter((serie) => {
    const title = serie.title || '';
    const year = serie.year;
    const searchLower = debouncedSearchTerm.toLowerCase().trim();
    
    const matchesTitle = title
      .toLowerCase()
      .includes(searchLower);
    
    const matchesYear = searchLower && /^\d+$/.test(searchLower) && 
      year && 
      year.toString() === searchLower;
    
    const matchesRating = !minRating || (serie.rating && serie.rating >= minRating);
    
    let matchesGenre = true;
    if (selectedGenre) {
      try {
        const serieGenres = serie.genres ? JSON.parse(serie.genres) : [];
        matchesGenre = serieGenres.includes(selectedGenre);
      } catch (e) {
        matchesGenre = false;
      }
    }

    // Filtrar por status
    const matchesStatus = filterStatus === 'all' ? true : serie.status_id === parseInt(filterStatus);
    
    return (matchesTitle || matchesYear) && matchesRating && matchesGenre && matchesStatus;
  });

  /**
   * Filtrar películas según búsqueda, rating y género
   * Busca por título, año o director
   * Aplica paginación después de filtrar
   */
  const searchedMovies = sortedMovies.filter((movie) => {
    const title = movie.title || '';
    const year = movie.year;
    const director = movie.director || '';
    const searchLower = debouncedSearchTerm.toLowerCase().trim();
    
    // Buscar por título
    const matchesTitle = title
      .toLowerCase()
      .includes(searchLower);
    
    // Buscar por año (si el término de búsqueda es un número)
    const matchesYear = searchLower && /^\d+$/.test(searchLower) && 
      year && 
      year.toString() === searchLower;
    
    // Buscar por director
    const matchesDirector = searchLower && 
      director
        .toLowerCase()
        .includes(searchLower);
    
    // Filtrar por rating mínimo
    const matchesRating = !minRating || (movie.rating && movie.rating >= minRating);
    
    // Filtrar por género
    let matchesGenre = true;
    if (selectedGenre) {
      try {
        const movieGenres = movie.genres ? JSON.parse(movie.genres) : [];
        matchesGenre = movieGenres.includes(selectedGenre);
      } catch (e) {
        matchesGenre = false;
      }
    }

    // Filtrar por status
    const matchesStatus = filterStatus === 'all' ? true : movie.status_id === parseInt(filterStatus);
    
    return (matchesTitle || matchesYear || matchesDirector) && matchesRating && matchesGenre && matchesStatus;
  });

  // Calcular paginación ANTES de usarla
  const from = currentPage * pageSize;
  const to = from + pageSize;

  // Aplicar paginación al resultado de búsqueda de movies
  const filteredMovies = searchedMovies.slice(from, to);
  const searchTotalPages = Math.ceil(searchedMovies.length / pageSize);

  // Aplicar paginación al resultado de búsqueda de series
  const filteredSeries = searchedSeries.slice(from, to);
  const searchSeriesTotalPages = Math.ceil(searchedSeries.length / pageSize);

  // Filtrar libros según búsqueda, rating y status
  const searchedBooks = sortedBooks.filter((book) => {
    const title = book.title || '';
    const author = book.author || '';
    const isbn = book.isbn || '';
    const searchLower = debouncedSearchTerm.toLowerCase().trim();
    const matchesTitle = title.toLowerCase().includes(searchLower);
    const matchesAuthor = searchLower && author.toLowerCase().includes(searchLower);
    const matchesIsbn = searchLower && isbn.replace(/[-\s]/g, '').includes(searchLower.replace(/[-\s]/g, ''));
    const matchesRating = !minRating || (book.rating && book.rating >= minRating);
    const matchesStatus = filterStatus === 'all' ? true : book.status_id === parseInt(filterStatus);
    return (matchesTitle || matchesAuthor || matchesIsbn) && matchesRating && matchesStatus;
  });

  // Aplicar paginación al resultado de búsqueda de books
  const filteredBooks = searchedBooks.slice(from, to);
  const searchBooksTotalPages = Math.ceil(searchedBooks.length / pageSize);

  // Determinar qué mostrar según el modo de vista
  const displayList = viewMode === 'movies' ? filteredMovies : viewMode === 'series' ? filteredSeries : filteredBooks;
  const displayTotal = viewMode === 'movies' ? searchTotalPages : viewMode === 'series' ? searchSeriesTotalPages : searchBooksTotalPages;
  const displayMovies = viewMode === 'movies';

  const handlePrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    const maxPage = viewMode === 'movies' ? searchTotalPages : viewMode === 'series' ? searchSeriesTotalPages : searchBooksTotalPages;
    if (currentPage < maxPage - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleFilterChange = (newFilter) => {
    setFilterStatus(newFilter);
    setCurrentPage(0);
  };

  /**
   * Limpiar todos los filtros (al hacer click en el título)
   */
  const clearAllFilters = () => {
    setFilterStatus('all');
    setMinRating(0);
    setSelectedGenre(null);
    setSearchTerm('');
    setSorts((prev) => {
      if (!prev[viewMode]) return prev;
      const next = { ...prev };
      delete next[viewMode];
      localStorage.setItem('watchlog_sorts', JSON.stringify(next));
      return next;
    });
    setCurrentPage(0);
  };

  // Render de la UI - Siempre mostrar la app (sin pantalla de login al inicio)
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <main className="container mx-auto px-3 py-4 sm:px-4 sm:py-6 md:px-4 md:py-8 max-w-7xl">
        {/* Header */}
        <div className="flex flex-col gap-4 mb-6 sm:mb-8">
          {/* Title and Logo */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => {
                // Reset everything to initial state
                clearAllFilters();
                setShowAddMovieModal(false);
              }}
              className="flex items-center gap-2 sm:gap-3 hover:opacity-80 transition cursor-pointer group flex-shrink-0"
              title="Click to reset filters"
            >
              <Film className="w-8 sm:w-10 h-8 sm:h-10 text-purple-400 group-hover:scale-110 transition flex-shrink-0" />
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white">Ivan's WatchLog</h1>
            </button>

            {/* View Mode Toggle */}
            <div className="ml-auto sm:ml-8 flex gap-1 sm:gap-2">
              <button
                onClick={() => {
                  setViewMode('movies');
                  setCurrentPage(0);
                }}
                className={`px-2 sm:px-3 py-1.5 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 transition whitespace-nowrap ${
                  viewMode === 'movies'
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                <Film size={14} className="hidden sm:block" /> Movies
              </button>
              <button
                onClick={() => {
                  setViewMode('series');
                  setCurrentPage(0);
                }}
                className={`px-2 sm:px-3 py-1.5 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 transition whitespace-nowrap ${
                  viewMode === 'series'
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                <Tv size={14} className="hidden sm:block" /> Series
              </button>
              <button
                onClick={() => {
                  setViewMode('books');
                  setCurrentPage(0);
                }}
                className={`px-2 sm:px-3 py-1.5 sm:py-2 rounded text-xs sm:text-sm font-semibold flex items-center gap-1 transition whitespace-nowrap ${
                  viewMode === 'books'
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                <BookOpen size={14} className="hidden sm:block" /> Books
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 w-full">
            <button
              onClick={() => {
                if (viewMode === 'movies') {
                  if (!user) {
                    setPendingAction(() => () => fillMissingTMDBData(allMovies));
                    setShowLoginModal(true);
                  } else {
                    fillMissingTMDBData(allMovies);
                  }
                } else if (viewMode === 'books') {
                  if (!user) {
                    setPendingAction(() => () => fillMissingIsbnData(allBooks));
                    setShowLoginModal(true);
                  } else {
                    fillMissingIsbnData(allBooks);
                  }
                }
              }}
              disabled={viewMode === 'series'}
              className={`px-3 py-2 sm:px-4 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-xs sm:text-sm font-semibold flex-1 sm:flex-none whitespace-nowrap ${viewMode === 'series' ? 'opacity-50 cursor-not-allowed' : ''}`}
              title={viewMode === 'movies' ? 'Fill poster, year, director and genres from TMDB' : 'Fill missing ISBNs from Google Books'}
            >
              🔍 Complete
            </button>
            <button
              onClick={() => setShowExportModal(true)}
              className={`px-3 py-2 sm:px-4 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-xs sm:text-sm font-semibold flex-1 sm:flex-none whitespace-nowrap`}
              title={`Export your ${viewMode === 'movies' ? 'movie library' : viewMode === 'series' ? 'series library' : 'book library'}`}
            >
              💾 Export
            </button>
            <button
              onClick={() => {
                if (!user) {
                  setShouldOpenAddMovieAfterLogin(true);
                  setShowLoginModal(true);
                } else {
                  setShowAddMovieModal(true);
                }
              }}
              className={`px-3 py-2 sm:px-4 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-xs sm:text-sm font-semibold flex-1 sm:flex-none whitespace-nowrap`}
            >
              ➕ Add
            </button>
            {user && (
              <button
                onClick={logout}
                className={`px-3 py-2 sm:px-4 sm:py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition text-xs sm:text-sm font-semibold flex-1 sm:flex-none whitespace-nowrap`}
              >
                Logout
              </button>
            )}
          </div>
        </div>

        {/* Filtros */}
        <div className="mb-4 sm:mb-6">
          <Filters
            searchTerm={searchTerm}
            onSearchChange={(term) => {
              setSearchTerm(term);
              setCurrentPage(0);
            }}
            minRating={minRating}
            onMinRatingChange={(rating) => {
              setMinRating(rating);
              setCurrentPage(0);
            }}
            selectedGenre={selectedGenre}
            onGenreChange={(genre) => {
              setSelectedGenre(genre);
              setCurrentPage(0);
            }}
            genres={genres}
            viewMode={viewMode}
            sortBy={sortBy}
            onSortChange={handleSortChange}
            sortOptions={SORT_OPTIONS[viewMode] || SORT_OPTIONS.movies}
          />
        </div>

        {/* Estadísticas */}
        <div className="mb-4 sm:mb-6">
          <Stats
            movies={viewMode === 'movies' ? sortedMovies : viewMode === 'series' ? sortedSeries : sortedBooks}
            statuses={
              viewMode === 'movies'
                ? statuses.filter(s => s.description !== 'Watching')
                : viewMode === 'series'
                  ? statuses
                  : bookStatuses
            }
            filterStatus={filterStatus}
            onFilterChange={handleFilterChange}
          />
        </div>

        {/* Status de completar datos TMDB */}
        {fillingTMDB && (
          <div className="bg-slate-800 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 border border-blue-500">
            <p className="text-white text-xs sm:text-sm">{tmdbFillStatus}</p>
          </div>
        )}

        {/* Status de completar ISBNs */}
        {fillingIsbn && (
          <div className="bg-slate-800 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 border border-blue-500">
            <p className="text-white text-xs sm:text-sm">{isbnFillStatus}</p>
          </div>
        )}

        {/* Lista de películas/series */}
        {loading ? (
          <LoadingSpinner />
        ) : displayList.length === 0 ? (
          <div className="text-center text-slate-400 py-8 sm:py-12 text-sm sm:text-base">
            No {viewMode === 'movies' ? 'movies' : viewMode === 'series' ? 'series' : 'books'} to show
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
              {displayList.map((item, index) => (
                <div key={`${viewMode}-${item.id}`}>
                  {viewMode === 'movies' ? (
                    <MovieCard
                      movie={item}
                      statuses={statuses.filter(s => s.description !== 'Watching')}
                      onStatusChange={handleStatusChange}
                      onDelete={handleDelete}
                      onRatingChange={handleRatingChange}
                      priority={index === 0}
                    />
                  ) : viewMode === 'series' ? (
                    <SeriesCard
                      series={item}
                      statuses={statuses}
                      onStatusChange={handleSeriesStatusChange}
                      onDelete={handleSeriesDelete}
                      onUpdate={handleSeriesUpdate}
                      onRatingChange={handleSeriesRatingChange}
                      priority={index === 0}
                    />
                  ) : (
                    <BookCard
                      book={item}
                      bookStatuses={bookStatuses}
                      onStatusChange={handleBookStatusChange}
                      onDelete={handleDeleteBook}
                      onRatingChange={handleBookRatingChange}
                      priority={index === 0}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Controles de paginación */}
            <div className="mt-6 sm:mt-8 flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
              <button
                onClick={handlePrevPage}
                disabled={currentPage === 0}
                className={`px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-base ${BUTTON_STYLES.secondary_lg}`}
              >
                ← Prev
              </button>
              
              <span className="text-sm sm:text-base text-white whitespace-nowrap">
                Page {currentPage + 1} of {displayTotal || 1}
              </span>
              
              <button
                onClick={handleNextPage}
                disabled={currentPage >= displayTotal - 1}
                className={`px-2 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-base ${BUTTON_STYLES.secondary_lg}`}
              >
                Next →
              </button>
            </div>
          </>
        )}
      </main>

      {/* Modal de Login (Supabase Auth)
          Solo se abre cuando se intenta una acción de escritura (requireAuth);
          la navegación y lectura no piden sesión. */}
      <LoginModal
        show={showLoginModal}
        onSignIn={handleLoginModal}
        onClose={() => {
          setShowLoginModal(false);
          setPendingAction(null);
          setShouldOpenAddMovieAfterLogin(false);
        }}
      />

      {/* Add Movie/Series Modal */}
      {showAddMovieModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50 p-3 sm:p-6">
          <div className="bg-slate-800 rounded-lg p-4 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 sm:mb-6">
              <h2 className="text-lg sm:text-xl font-semibold text-white">
                Add New {viewMode === 'movies' ? 'Movie' : viewMode === 'series' ? 'Series' : 'Book'}
              </h2>
              <button
                onClick={() => setShowAddMovieModal(false)}
                className="text-slate-400 hover:text-white transition flex-shrink-0"
              >
                <X size={20} />
              </button>
            </div>
            
            <div>
              {viewMode === 'movies' ? (
                <AddItemForm
                  onAdd={(title) => {
                    handleAddMovie(title);
                    setShowAddMovieModal(false);
                  }}
                  isInModal={true}
                />
              ) : viewMode === 'series' ? (
                <AddItemForm
                  onAdd={(title) => {
                    handleAddSeries(title);
                    setShowAddMovieModal(false);
                  }}
                  placeholder="Series title..."
                  isInModal={true}
                />
              ) : (
                <AddItemForm
                  onAdd={(title) => {
                    handleAddBook(title);
                    setShowAddMovieModal(false);
                  }}
                  placeholder="Book title..."
                  isInModal={true}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <Export
          movies={viewMode === 'movies' ? sortedMovies : viewMode === 'series' ? sortedSeries : sortedBooks}
          onClose={() => setShowExportModal(false)}
          viewMode={viewMode}
        />
      )}
    </div>
  );
};

export default App;