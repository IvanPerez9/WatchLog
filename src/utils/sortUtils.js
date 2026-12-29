/**
 * Ordenación de la lista.
 *
 * La app descarga entera la biblioteca (getAll(0, 10000)) y filtra/pagina
 * en el navegador, así que ordenar aquí es suficiente y lo que se ve es
 * exactamente lo ordenado. El orden se guarda en localStorage, una
 * preferencia por pestaña (movies / series / books).
 */

/** Orden por defecto: el mismo con el que llegan los datos del servidor. */
export const DEFAULT_SORT = 'updated_desc';

/** Opciones del desplegable, por pestaña. */
export const SORT_OPTIONS = {
  movies: [
    { value: 'updated_desc', label: 'Last updated' },
    { value: 'updated_asc', label: 'Oldest update' },
    { value: 'title_asc', label: 'Title A → Z' },
    { value: 'title_desc', label: 'Title Z → A' },
    { value: 'year_desc', label: 'Newest year first' },
    { value: 'year_asc', label: 'Oldest year first' },
    { value: 'rating_desc', label: 'Highest rated first' },
    { value: 'rating_asc', label: 'Lowest rated first' },
  ],
  series: [
    { value: 'updated_desc', label: 'Last updated' },
    { value: 'updated_asc', label: 'Oldest update' },
    { value: 'title_asc', label: 'Title A → Z' },
    { value: 'title_desc', label: 'Title Z → A' },
    { value: 'year_desc', label: 'Newest year first' },
    { value: 'year_asc', label: 'Oldest year first' },
    { value: 'rating_desc', label: 'Highest rated first' },
    { value: 'rating_asc', label: 'Lowest rated first' },
  ],
  books: [
    { value: 'updated_desc', label: 'Last updated' },
    { value: 'updated_asc', label: 'Oldest update' },
    { value: 'title_asc', label: 'Title A → Z' },
    { value: 'title_desc', label: 'Title Z → A' },
    { value: 'author_asc', label: 'Author A → Z' },
    { value: 'author_desc', label: 'Author Z → A' },
    { value: 'year_desc', label: 'Newest year first' },
    { value: 'year_asc', label: 'Oldest year first' },
    { value: 'rating_desc', label: 'Highest rated first' },
    { value: 'rating_asc', label: 'Lowest rated first' },
  ],
};

/** Cadena sin distinción de mayúsculas ni tildes ("El título" ≈ "el titulo"). */
const cmpText = (a, b) =>
  String(a ?? '').localeCompare(String(b ?? ''), undefined, { sensitivity: 'base' });

/** Texto con `dir` (+1 ascendente, -1 descendente); vacíos siempre al final. */
const textComparator = (dir) => (a, b) => {
  const av = a ?? '';
  const bv = b ?? '';
  if (av === '' && bv === '') return 0;
  if (av === '') return 1;
  if (bv === '') return -1;
  return dir * cmpText(av, bv);
};

/** Número con `dir`; los nulos van al final en ambos sentidos. */
const numberComparator = (dir) => (a, b) => {
  const av = a == null ? null : Number(a);
  const bv = b == null ? null : Number(b);
  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;
  return dir * (av - bv);
};

/** Fecha (string ISO) con `dir`; las nulas van al final. */
const dateComparator = (dir) => (a, b) => {
  const av = a ? new Date(a).getTime() : null;
  const bv = b ? new Date(b).getTime() : null;
  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;
  return dir * (av - bv);
};

/**
 * Comparadores por campo: reciben la fila completa y extraen el valor.
 * (Si recibieran el valor directamente, `String({})` sería "[object Object]"
 *  y todo acabaría empatado.)
 */
const COMPARATORS = {
  updated_desc: (a, b) => dateComparator(-1)(a?.updated_at, b?.updated_at),
  updated_asc: (a, b) => dateComparator(1)(a?.updated_at, b?.updated_at),
  title_asc: (a, b) => textComparator(1)(a?.title, b?.title),
  title_desc: (a, b) => textComparator(-1)(a?.title, b?.title),
  author_asc: (a, b) => textComparator(1)(a?.author, b?.author),
  author_desc: (a, b) => textComparator(-1)(a?.author, b?.author),
  year_desc: (a, b) => numberComparator(-1)(a?.year, b?.year),
  year_asc: (a, b) => numberComparator(1)(a?.year, b?.year),
  rating_desc: (a, b) => numberComparator(-1)(a?.rating, b?.rating),
  rating_asc: (a, b) => numberComparator(1)(a?.rating, b?.rating),
};

/**
 * Devuelve una copia de `list` ordenada según `sortBy`.
 * Desempate por título y después por id para que el orden sea estable.
 * Si `sortBy` no es válido devuelve la lista tal cual (sin romper nada).
 */
export const applySort = (list, sortBy) => {
  const compare = COMPARATORS[sortBy];
  if (!compare || !Array.isArray(list)) return list;

  return [...list].sort((a, b) => {
    const result = compare(a, b);
    if (result !== 0) return result;
    const byTitle = textComparator(1)(a?.title, b?.title);
    if (byTitle !== 0) return byTitle;
    return (a?.id ?? 0) - (b?.id ?? 0);
  });
};
