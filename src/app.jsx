/**
 * Componente principal App
 * Orquesta toda la aplicación
 * Similar a un @Controller o clase Main en Spring
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Film, Tv, BookOpen, Plus, Download, Sparkles, LogOut, SearchX, Loader2 } from 'lucide-react';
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
import { GridSkeleton } from './components/common/Skeleton.jsx';
import EmptyState from './components/common/EmptyState.jsx';
import ErrorBanner from './components/common/ErrorBanner.jsx';
import Modal from './components/common/Modal.jsx';
import ToastStack from './components/common/ToastStack.jsx';

const VIEW_TABS = [
  { id: 'movies', label: 'Movies', icon: Film, singular: 'movie' },
  { id: 'series', label: 'Series', icon: Tv, singular: 'series' },
  { id: 'books', label: 'Books', icon: BookOpen, singular: 'book' },
];

const App = () => {
  // Get current page from URL params
  const searchParams = new URLSearchParams(window.location.search);
  const pageFromURL = parseInt(searchParams.get('page') || '0');
  
  // Global application state
  const [movies, setMovies] = useState([]);  // Movies on current page (20)
  const [allMovies, setAllMovies] = useState([]);  // All movies (for search and stats)
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [loginError, setLoginError] = useState(null);
  const [toasts, setToasts] = useState([]);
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

  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);
  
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
      setLoadError('We could not load your series. Check your connection and try again.');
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
      setLoadError('We could not load your series. Check your connection and try again.');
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
      setLoadError('We could not load your books. Check your connection and try again.');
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
      setLoadError('We could not load your books. Check your connection and try again.');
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
    setLoadError(null);
    try {
      setLoading(true);
      await loadStatuses();
      await loadGenres();

      if (viewMode === 'movies') {
        await loadMovies();
        await loadAllMovies();
      } else if (viewMode === 'series') {
        await loadSeries();
        await loadAllSeries();
      } else {
        await loadBooks();
        await loadAllBooks();
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
      setLoadError('We could not load your library. Check your connection and try again.');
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
    setLoginError(null);
    const error = await login(email, password);
    if (error) {
      setLoginError(error.message || 'Could not sign in. Please try again.');
      return;
    }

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

  const handleLogout = async () => {
    const error = await logout();
    if (error) notify('Could not sign out. Please try again.', 'error');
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
      setLoadError('We could not load your movies. Check your connection and try again.');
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
      setLoadError('We could not load your movies. Check your connection and try again.');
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
      setTMDBFillStatus('All information is complete');
      setFillingTMDB(false);
      notify('All movies already have complete information.');
      return;
    }

    setTMDBFillStatus(`Found ${moviesWithMissingData.length} incomplete movies. Starting search...`);

    let updated = 0;
    for (const movie of moviesWithMissingData) {
      try {
        setTMDBFillStatus(`Fetching info: ${movie.title}...`);
        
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
            setTMDBFillStatus(`${updated}/${moviesWithMissingData.length} movies updated`);
          }
        } else {
          setTMDBFillStatus(`No info found: ${movie.title}`);
        }

        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`Error processing ${movie.title}:`, error);
        setTMDBFillStatus(`Error on: ${movie.title}`);
      }
    }

    setTMDBFillStatus(`Done! ${updated} movies updated`);
    await loadAllMovies();
    setFillingTMDB(false);
    notify(`Metadata updated for ${updated} ${updated === 1 ? 'movie' : 'movies'}.`);
  };

  /**
   * Busca y rellena ISBNs que faltan en libros ya guardados usando Google Books
   */
  const fillMissingIsbnData = async (booksToProcess) => {
    setFillingIsbn(true);
    setIsbnFillStatus('Preparing search...');

    const booksWithoutIsbn = booksToProcess.filter(b => !b.isbn);

    if (booksWithoutIsbn.length === 0) {
      setIsbnFillStatus('All books already have an ISBN');
      setFillingIsbn(false);
      notify('All books already have an ISBN.');
      return;
    }

    setIsbnFillStatus(`${booksWithoutIsbn.length} books without ISBN. Starting search...`);

    let updated = 0;
    for (const book of booksWithoutIsbn) {
      try {
        setIsbnFillStatus(`Looking up ISBN: ${book.title}...`);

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
          setIsbnFillStatus(`${updated}/${booksWithoutIsbn.length} ISBNs updated`);
        } else {
          setIsbnFillStatus(`No ISBN found: ${book.title}`);
        }

        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error(`Error processing ${book.title}:`, error);
        setIsbnFillStatus(`Error on: ${book.title}`);
      }
    }

    setIsbnFillStatus(`Done! ${updated} ISBNs updated`);
    await loadAllBooks();
    setFillingIsbn(false);
    notify(`ISBNs updated for ${updated} ${updated === 1 ? 'book' : 'books'}.`);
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
      notify(`Added "${title}" to your movies.`);

      // Resetear página y búsqueda DESPUÉS de crear
      setCurrentPage(0);
      setSearchTerm('');
      
      // Refresco de sincronización después de 500ms
      setTimeout(() => {
        loadAllMovies();
      }, 500);
    } catch (error) {
      console.error('Error adding movie:', error);
      notify('Could not add the movie. Please try again.', 'error');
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
          notify('Could not update the status. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error updating movie:', error);
      notify('Could not update the status.', 'error');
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
          notify('Could not save the rating. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error updating rating:', error);
      notify('Could not save the rating.', 'error');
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
          notify('Could not save the rating. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error updating series rating:', error);
      notify('Could not save the rating.', 'error');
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
        .then(() => notify('Movie deleted.'))
        .catch((error) => {
          console.error('Error deleting movie:', error);
          // Revertir cambios si falla
          setAllMovies(oldAllMovies);
          setMovies(oldMovies);
          notify('Could not delete the movie. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error deleting movie:', error);
      notify('Could not delete the movie.', 'error');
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
      notify(`Added "${title}" to your series.`);

      // Resetear página y búsqueda
      setCurrentPage(0);
      setSearchTerm('');
      
      // Refresco de sincronización
      setTimeout(() => {
        loadAllSeries();
      }, 500);
    } catch (error) {
      console.error('Error adding series:', error);
      notify('Could not add the series. Please try again.', 'error');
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
          notify('Could not update the series. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error updating series:', error);
      notify('Could not update the series.', 'error');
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
        .then(() => notify('Series deleted.'))
        .catch((error) => {
          console.error('Error deleting series:', error);
          setAllSeries(oldAllSeries);
          setSeries(oldSeries);
          notify('Could not delete the series. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error deleting series:', error);
      notify('Could not delete the series.', 'error');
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
          notify('Could not update the status. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error updating series status:', error);
      notify('Could not update the status.', 'error');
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
      notify(`Added "${title}" to your books.`);

      setCurrentPage(0);
      setSearchTerm('');

      setTimeout(() => { loadAllBooks(); }, 500);
    } catch (error) {
      console.error('Error adding book:', error);
      notify('Could not add the book. Please try again.', 'error');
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
          notify('Could not update the status. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error updating book status:', error);
      notify('Could not update the status.', 'error');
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
          notify('Could not save the rating. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error updating book rating:', error);
      notify('Could not save the rating.', 'error');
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
        .then(() => notify('Book deleted.'))
        .catch((error) => {
          console.error('Error deleting book:', error);
          setAllBooks(oldAllBooks);
          setBooks(oldBooks);
          notify('Could not delete the book. Change reverted.', 'error');
        });
    } catch (error) {
      console.error('Error deleting book:', error);
      notify('Could not delete the book.', 'error');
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

  // Datos para estados vacíos
  const sourceCount = viewMode === 'movies' ? allMovies.length : viewMode === 'series' ? allSeries.length : allBooks.length;
  const hasActiveFilters = Boolean(searchTerm || filterStatus !== 'all' || minRating > 0 || selectedGenre);
  const currentTab = VIEW_TABS.find((tab) => tab.id === viewMode) || VIEW_TABS[0];

  const handleOpenAdd = () => {
    if (!user) {
      setShouldOpenAddMovieAfterLogin(true);
      setShowLoginModal(true);
    } else {
      setShowAddMovieModal(true);
    }
  };

  const handleCompleteData = () => {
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
  };

  const closeLoginModal = () => {
    setShowLoginModal(false);
    setLoginError(null);
    setPendingAction(null);
    setShouldOpenAddMovieAfterLogin(false);
  };

  // Render de la UI - Siempre mostrar la app (sin pantalla de login al inicio)
  return (
    <div className="min-h-screen bg-ink-900 text-paper">
      <main className="container mx-auto px-3 py-4 sm:px-4 sm:py-6 md:px-6 md:py-8 max-w-7xl">
        {/* Header */}
        <header className="flex flex-col gap-4 mb-6 sm:mb-8">
          {/* Title and View Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => {
                clearAllFilters();
                setShowAddMovieModal(false);
              }}
              className="flex items-center gap-2 sm:gap-3 self-start rounded-lg group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
              title="Click to reset filters"
              aria-label="Ivan's WatchLog — reset filters"
            >
              <Film className="w-8 sm:w-9 h-8 sm:h-9 text-accent-400 group-hover:rotate-6 transition flex-shrink-0" aria-hidden="true" />
              <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-paper">
                Ivan's WatchLog
              </h1>
            </button>

            {/* View Mode Toggle */}
            <div
              className="sm:ml-auto inline-flex w-full sm:w-auto bg-ink-800 border border-ink-700 rounded-lg p-1 gap-1"
              role="group"
              aria-label="Library view"
            >
              {VIEW_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setViewMode(tab.id);
                      setCurrentPage(0);
                    }}
                    aria-pressed={isActive}
                    className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-semibold transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 ${
                      isActive
                        ? 'bg-accent-400 text-ink-950'
                        : 'text-paper-muted hover:text-paper hover:bg-ink-700'
                    }`}
                  >
                    <Icon size={14} className="hidden sm:block" aria-hidden="true" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            <button type="button" onClick={handleOpenAdd} className={BUTTON_STYLES.primary}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add
            </button>
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className={BUTTON_STYLES.secondary}
              title={`Export your ${viewMode === 'movies' ? 'movie library' : viewMode === 'series' ? 'series library' : 'book library'}`}
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Export
            </button>
            <button
              type="button"
              onClick={handleCompleteData}
              disabled={viewMode === 'series' || fillingTMDB || fillingIsbn}
              className={BUTTON_STYLES.secondary}
              title={viewMode === 'movies' ? 'Fill poster, year, director and genres from TMDB' : 'Fill missing ISBNs from Google Books'}
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Complete
            </button>
            {user && (
              <button type="button" onClick={handleLogout} className={BUTTON_STYLES.dangerOutline}>
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Logout
              </button>
            )}
          </div>
        </header>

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

        {/* Banner de error de carga */}
        {loadError && (
          <ErrorBanner
            message={loadError}
            onRetry={loadInitialData}
            className="mb-4 sm:mb-6"
          />
        )}

        {/* Estado de completar datos TMDB / ISBN */}
        {fillingTMDB && (
          <div role="status" aria-live="polite" className="flex items-center gap-2.5 bg-ink-800 border border-accent-400/40 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6">
            <Loader2 className="w-4 h-4 animate-spin text-accent-400 flex-shrink-0" aria-hidden="true" />
            <p className="text-paper text-xs sm:text-sm">{tmdbFillStatus}</p>
          </div>
        )}
        {fillingIsbn && (
          <div role="status" aria-live="polite" className="flex items-center gap-2.5 bg-ink-800 border border-accent-400/40 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6">
            <Loader2 className="w-4 h-4 animate-spin text-accent-400 flex-shrink-0" aria-hidden="true" />
            <p className="text-paper text-xs sm:text-sm">{isbnFillStatus}</p>
          </div>
        )}

        {/* Lista de películas/series/libros */}
        {loading ? (
          <GridSkeleton count={10} />
        ) : displayList.length === 0 ? (
          sourceCount === 0 && !hasActiveFilters ? (
            <EmptyState
              icon={currentTab.icon}
              title={`Your ${viewMode} library is empty`}
              description={`Add your first ${currentTab.singular} to start tracking what you watch and read.`}
              actionLabel={`Add your first ${currentTab.singular}`}
              onAction={handleOpenAdd}
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title={`No ${viewMode} match your filters`}
              description="Try adjusting your search or filters to find what you're looking for."
              actionLabel="Clear filters"
              onAction={clearAllFilters}
              secondary
            />
          )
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
            <nav aria-label="Pagination" className="mt-6 sm:mt-8 flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
              <button
                type="button"
                onClick={handlePrevPage}
                disabled={currentPage === 0}
                className={`${BUTTON_STYLES.secondary_lg} px-3 sm:px-4`}
              >
                ← Prev
              </button>

              <span className="text-sm sm:text-base text-paper whitespace-nowrap">
                Page {currentPage + 1} of {displayTotal || 1}
              </span>

              <button
                type="button"
                onClick={handleNextPage}
                disabled={currentPage >= displayTotal - 1}
                className={`${BUTTON_STYLES.secondary_lg} px-3 sm:px-4`}
              >
                Next →
              </button>
            </nav>
          </>
        )}
      </main>

      {/* Modal de Login (Supabase Auth)
          Solo se abre cuando se intenta una acción de escritura (requireAuth);
          la navegación y lectura no piden sesión. */}
      <LoginModal
        show={showLoginModal}
        onSignIn={handleLoginModal}
        onClose={closeLoginModal}
        error={loginError}
      />

      {/* Add Movie/Series/Book Modal */}
      <Modal
        open={showAddMovieModal}
        onClose={() => setShowAddMovieModal(false)}
        title={`Add New ${viewMode === 'movies' ? 'Movie' : viewMode === 'series' ? 'Series' : 'Book'}`}
      >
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
      </Modal>

      {/* Export Modal */}
      {showExportModal && (
        <Export
          movies={viewMode === 'movies' ? sortedMovies : viewMode === 'series' ? sortedSeries : sortedBooks}
          onClose={() => setShowExportModal(false)}
          viewMode={viewMode}
          notify={notify}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default App;
