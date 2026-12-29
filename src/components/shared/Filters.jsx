import React from 'react';
import { SearchIcon, StarIcon, FilmIcon, CloseIcon, SortIcon } from '../common/Icons.jsx';
import { INPUT_STYLES } from '../../styles/buttonStyles.js';

const SEARCH_HINTS = {
  movies: [
    { label: 'Title', example: 'Interstellar' },
    { label: 'Director', example: 'Nolan' },
    { label: 'Year', example: '2014' },
  ],
  series: [
    { label: 'Title', example: 'Breaking Bad' },
    { label: 'Year', example: '2008' },
  ],
  books: [
    { label: 'Title', example: 'Don Quixote' },
    { label: 'Author', example: 'Cervantes' },
    { label: 'ISBN', example: '978-...' },
  ],
};

const SEARCH_PLACEHOLDERS = {
  movies: 'Search by title, director or year...',
  series: 'Search by title or year...',
  books: 'Search by title, author or ISBN...',
};

const SELECT_STYLES =
  'bg-ink-700 border border-ink-600 text-paper px-2 sm:px-3 py-2 rounded-lg text-base sm:text-sm hover:bg-ink-600 transition focus:outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-400/40 flex-1 sm:flex-none';

const Filters = ({
  searchTerm,
  onSearchChange,
  minRating = 0,
  onMinRatingChange,
  selectedGenre = null,
  onGenreChange,
  genres = [],
  viewMode = 'movies',
  sortBy = null,
  onSortChange = null,
  sortOptions = []
}) => {
  const hints = SEARCH_HINTS[viewMode] || SEARCH_HINTS.movies;

  return (
    <section className="bg-ink-800 border border-ink-700 rounded-xl p-3 sm:p-4 md:p-5" aria-label="Search and filters">
      <div className="flex flex-col gap-3 sm:gap-4">
        {/* First row: Search */}
        <div className="flex flex-col gap-1.5">
          <div className="relative flex-1 w-full">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-paper-muted pointer-events-none" aria-hidden="true" />
            <label htmlFor="library-search" className="sr-only">
              Search library
            </label>
            <input
              id="library-search"
              type="text"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={SEARCH_PLACEHOLDERS[viewMode]}
              className={`${INPUT_STYLES} pl-9 sm:pl-10 pr-10 py-2.5`}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-paper-muted hover:text-paper transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300"
              >
                <CloseIcon className="w-4 sm:w-5 h-4 sm:h-5" aria-hidden="true" />
              </button>
            )}
          </div>
          {/* Search hints */}
          <div className="flex items-center gap-1.5 flex-wrap px-1">
            <span className="text-paper-muted text-xs">Search by:</span>
            {hints.map((hint, i) => (
              <span
                key={i}
                className="text-xs bg-ink-700 text-paper-dim px-2 py-0.5 rounded-full"
                title={`e.g. ${hint.example}`}
              >
                {hint.label}
              </span>
            ))}
          </div>
        </div>

        {/* Second row: Filters */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-stretch sm:items-center flex-wrap">
          {/* Rating Filter */}
          {onMinRatingChange && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <StarIcon className="w-4 h-4 text-paper-muted flex-shrink-0" aria-hidden="true" />
              <label htmlFor="filter-min-rating" className="text-paper-dim text-xs sm:text-sm font-semibold whitespace-nowrap flex-shrink-0">
                Min:
              </label>
              <select
                id="filter-min-rating"
                value={minRating}
                onChange={(e) => onMinRatingChange(Number(e.target.value))}
                className={SELECT_STYLES}
              >
                <option value={0}>All</option>
                <option value={0.5}>0.5+</option>
                <option value={1}>1+</option>
                <option value={1.5}>1.5+</option>
                <option value={2}>2+</option>
                <option value={2.5}>2.5+</option>
                <option value={3}>3+</option>
                <option value={3.5}>3.5+</option>
                <option value={4}>4+</option>
                <option value={4.5}>4.5+</option>
                <option value={5}>5</option>
              </select>
            </div>
          )}

          {/* Genre Filter */}
          {onGenreChange && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <FilmIcon className="w-4 h-4 text-paper-muted flex-shrink-0" aria-hidden="true" />
              <label htmlFor="filter-genre" className="text-paper-dim text-xs sm:text-sm font-semibold whitespace-nowrap flex-shrink-0">
                Genre:
              </label>
              <select
                id="filter-genre"
                value={selectedGenre || ''}
                onChange={(e) => onGenreChange(e.target.value || null)}
                disabled={genres.length === 0}
                className={SELECT_STYLES}
              >
                <option value="">All</option>
                {genres.map((genre) => (
                  <option key={genre.id} value={genre.name}>
                    {genre.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sort */}
          {onSortChange && sortOptions.length > 0 && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <SortIcon className="w-4 h-4 text-paper-muted flex-shrink-0" aria-hidden="true" />
              <label htmlFor="filter-sort" className="text-paper-dim text-xs sm:text-sm font-semibold whitespace-nowrap flex-shrink-0">
                Sort:
              </label>
              <select
                id="filter-sort"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                className={SELECT_STYLES}
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Filters;
