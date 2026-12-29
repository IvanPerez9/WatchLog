/**
 * Componente BookCard
 * Representa una tarjeta individual de libro
 * Sigue el mismo patrón visual que MovieCard y SeriesCard
 *
 * Props:
 * - book: { id, title, author, year, cover_path, status_id, rating, genres, pages, updated_at }
 * - bookStatuses: array de estados disponibles para libros
 * - onStatusChange: callback cuando cambia el estado
 * - onDelete: callback cuando se elimina
 * - onRatingChange: callback cuando cambia la calificación
 */

import React from 'react';
import { BookIcon } from '../common/Icons.jsx';
import { getRelativeTime } from '../../utils/dateUtils.js';
import { StarRating } from '../common/StarRating.jsx';
import Poster from '../common/Poster.jsx';

const SELECT_STYLES =
  'w-full bg-ink-700 border border-ink-600 text-paper text-base sm:text-xs px-2 py-1.5 rounded-md cursor-pointer hover:bg-ink-600 transition focus:outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-400/40';

const BookCard = ({ book, bookStatuses, onStatusChange, onDelete, onRatingChange, priority = false }) => {
  const [hoverRating, setHoverRating] = React.useState(0);
  const rating = book.rating || 0;

  const coverUrl = book.cover_path || null;

  const pendingStatus = bookStatuses?.find(s => s.description === 'Pending');
  const isPending = pendingStatus ? book.status_id === pendingStatus.id : false;

  const handleRate = (newRating) => {
    setHoverRating(0);
    onRatingChange(book.id, newRating);
  };

  const pages = book.pages || book.total_pages || null;

  return (
    <article className="bg-ink-800 border border-ink-700 rounded-xl overflow-hidden group transition hover:border-accent-400/60 hover:shadow-soft focus-within:border-accent-400/60">
      <Poster
        src={coverUrl}
        alt={book.title}
        priority={priority}
        fallback={BookIcon}
        onDelete={() => onDelete(book.id)}
        deleteLabel={`Delete ${book.title}`}
      />

      {/* Info */}
      <div className="p-2 sm:p-3">
        <h2
          className="font-display text-paper text-sm sm:text-base font-semibold leading-snug mb-0.5 truncate"
          title={book.title}
        >
          {book.title}
        </h2>

        {book.author && (
          <p className="text-paper-muted text-xs mb-0.5 truncate" title={book.author}>
            {book.author}
          </p>
        )}

        {(book.year || pages) && (
          <p className="text-paper-muted text-xs sm:mb-1">
            {book.year && pages
              ? `Published in ${book.year}, ${pages} pages long.`
              : book.year
                ? `Published in ${book.year}.`
                : `${pages} pages long.`}
          </p>
        )}

        <p className="text-paper-muted text-xs mb-1 sm:mb-2">
          Updated {getRelativeTime(book.updated_at)}
        </p>

        {/* Rating */}
        <div className="mb-2 pb-2 border-b border-ink-700 min-h-[2.5rem] sm:min-h-[2.75rem]">
          <StarRating
            rating={rating}
            hoverRating={hoverRating}
            isPending={isPending}
            onRate={handleRate}
            onHover={setHoverRating}
            showText
            label={`Rating for ${book.title}`}
            pendingMessage="Rate when you start reading"
          />
        </div>

        {/* Status selector */}
        <select
          value={book.status_id}
          onChange={(e) => onStatusChange(book.id, parseInt(e.target.value))}
          aria-label={`Status for ${book.title}`}
          className={SELECT_STYLES}
        >
          {bookStatuses?.map((status) => (
            <option key={status.id} value={status.id}>
              {status.description}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
};

export default BookCard;
