/**
 * Componente MovieCard
 * Representa una tarjeta individual de película
 *
 * - movie: object with {id, title, year, status_id, poster_path}
 * - statuses: array of available statuses
 * - onStatusChange: callback when status changes
 * - onDelete: callback cuando se elimina
 * - onRatingChange: callback cuando cambia la calificación
 */

import React from 'react';
import { FilmIcon } from '../common/Icons.jsx';
import { tmdbApi } from '../../api/tmdb.js';
import { getRelativeTime } from '../../utils/dateUtils.js';
import { StarRating } from '../common/StarRating.jsx';
import Poster from '../common/Poster.jsx';

const SELECT_STYLES =
  'w-full bg-ink-700 border border-ink-600 text-paper text-base sm:text-xs px-2 py-1.5 rounded-md cursor-pointer hover:bg-ink-600 transition focus:outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-400/40';

const MovieCard = ({ movie, statuses, onStatusChange, onDelete, onRatingChange, priority = false }) => {
  const posterUrl = tmdbApi.getPosterUrl(movie.poster_path);
  const [hoverRating, setHoverRating] = React.useState(0);
  const rating = movie.rating || 0;

  const pendingStatus = statuses?.find(s => s.description === 'Pending');
  const isPending = movie.status_id === pendingStatus?.id;

  const handleRate = (newRating) => {
    setHoverRating(0);
    onRatingChange(movie.id, newRating);
  };

  return (
    <article className="bg-ink-800 border border-ink-700 rounded-xl overflow-hidden group transition hover:border-accent-400/60 hover:shadow-soft focus-within:border-accent-400/60">
      <Poster
        src={posterUrl}
        alt={movie.title}
        priority={priority}
        fallback={FilmIcon}
        onDelete={() => onDelete(movie.id)}
        deleteLabel={`Delete ${movie.title}`}
      />

      {/* Info */}
      <div className="p-2 sm:p-3">
        <h2
          className="font-display text-paper text-sm sm:text-base font-semibold leading-snug mb-0.5 truncate"
          title={movie.title}
        >
          {movie.title}
        </h2>

        {movie.year && (
          <div className="text-paper-muted text-xs sm:mb-1">{movie.year}</div>
        )}

        <p className="text-paper-muted text-xs mb-1 sm:mb-2">Updated {getRelativeTime(movie.updated_at)}</p>

        {/* Rating */}
        <div className="mb-2 pb-2 border-b border-ink-700 min-h-[2.5rem] sm:min-h-[2.75rem]">
          <StarRating
            rating={rating}
            hoverRating={hoverRating}
            isPending={isPending}
            onRate={handleRate}
            onHover={setHoverRating}
            showText
            label={`Rating for ${movie.title}`}
            pendingMessage="Rate when you watch it"
          />
        </div>

        {/* Status selector */}
        <select
          value={movie.status_id}
          onChange={(e) => onStatusChange(movie.id, parseInt(e.target.value))}
          aria-label={`Status for ${movie.title}`}
          className={SELECT_STYLES}
        >
          {statuses.map((status) => (
            <option key={status.id} value={status.id}>
              {status.description}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
};

export default MovieCard;
