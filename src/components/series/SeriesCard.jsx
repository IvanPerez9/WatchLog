import React, { useState } from 'react';
import { SeriesIcon } from '../common/Icons.jsx';
import { getRelativeTime } from '../../utils/dateUtils.js';
import { StarRating } from '../common/StarRating.jsx';
import Poster from '../common/Poster.jsx';

const SELECT_STYLES =
  'w-full bg-ink-700 border border-ink-600 text-paper text-base sm:text-xs px-2 py-1.5 rounded-md cursor-pointer hover:bg-ink-600 transition focus:outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-400/40';

const SEASON_BUTTON_STYLES =
  'px-2 py-1 bg-ink-600 hover:bg-ink-500 active:bg-ink-500 disabled:bg-ink-800 disabled:border disabled:border-ink-700 disabled:opacity-50 text-paper rounded-md text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-800';

/**
 * SeriesCard Component - Display card for TV series
 * Similar to MovieCard but with series-specific information
 * (total_seasons, current_season)
 */
export const SeriesCard = ({ series, statuses, onDelete, onUpdate, onStatusChange, onRatingChange, priority = false }) => {
  const [hoverRating, setHoverRating] = useState(0);
  const [currentSeason, setCurrentSeason] = useState(series.current_season || 1);

  const pendingStatus = statuses?.find(s => s.description === 'Pending');
  const isPending = series.status_id === pendingStatus?.id;
  const posterUrl = series.poster_path
    ? (/^https?:\/\//.test(series.poster_path) ? series.poster_path : `https://image.tmdb.org/t/p/w300${series.poster_path}`)
    : null;
  const rating = series.rating || 0;

  const handleRate = (newRating) => {
    setHoverRating(0);
    onRatingChange(series.id, newRating);
  };

  const changeSeason = async (newSeason) => {
    setCurrentSeason(newSeason);
    await onUpdate(series.id, { current_season: newSeason });
  };

  const progressPercentage = series.total_seasons
    ? isPending && currentSeason === 1
      ? 0
      : (currentSeason / series.total_seasons) * 100
    : 0;

  return (
    <article className="bg-ink-800 border border-ink-700 rounded-xl overflow-hidden group transition hover:border-accent-400/60 hover:shadow-soft focus-within:border-accent-400/60">
      <Poster
        src={posterUrl}
        alt={series.title}
        priority={priority}
        fallback={SeriesIcon}
        onDelete={() => onDelete(series.id)}
        deleteLabel={`Delete ${series.title}`}
      />

      {/* Content */}
      <div className="p-2 sm:p-3">
        <h2
          className="font-display text-paper text-sm sm:text-base font-semibold leading-snug mb-0.5 truncate"
          title={series.title}
        >
          {series.title}
        </h2>
        {series.year && (
          <p className="text-xs text-paper-muted sm:mb-1">{series.year}</p>
        )}

        <p className="text-paper-muted text-xs mb-1 sm:mb-2">Updated {getRelativeTime(series.updated_at)}</p>

        {/* Rating */}
        <div className="mb-2 pb-2 border-b border-ink-700 min-h-[2.5rem] sm:min-h-[2.75rem]">
          <StarRating
            rating={rating}
            hoverRating={hoverRating}
            isPending={isPending}
            onRate={handleRate}
            onHover={setHoverRating}
            showText
            label={`Rating for ${series.title}`}
            pendingMessage="Rate when you watch it"
          />
        </div>

        {/* Progress Bar - Seasons Watched */}
        <div className="mb-2 bg-ink-700 rounded-lg p-2">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-semibold text-paper-dim">
              S{currentSeason}/{series.total_seasons ?? '?'}
            </span>
            <span className="text-xs text-paper-muted">{Math.round(progressPercentage)}%</span>
          </div>
          <div className="w-full bg-ink-600 rounded-full h-1.5" role="presentation">
            <div
              className="bg-accent-400 h-1.5 rounded-full transition-all"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {/* Season Controls */}
        <div className="mb-2 bg-ink-700 rounded-lg p-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-paper-dim">Season</span>
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => currentSeason > 1 && changeSeason(currentSeason - 1)}
                disabled={currentSeason <= 1}
                aria-label="Previous season"
                className={SEASON_BUTTON_STYLES}
              >
                −
              </button>
              <span
                className="text-xs sm:text-sm font-bold text-paper min-w-8 text-center"
                aria-live="polite"
              >
                {currentSeason}/{series.total_seasons ?? '?'}
              </span>
              <button
                type="button"
                onClick={() => series.total_seasons && currentSeason < series.total_seasons && changeSeason(currentSeason + 1)}
                disabled={!series.total_seasons || currentSeason >= series.total_seasons}
                aria-label="Next season"
                className={SEASON_BUTTON_STYLES}
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Status selector */}
        <select
          value={series.status_id}
          onChange={(e) => onStatusChange(series.id, parseInt(e.target.value))}
          aria-label={`Status for ${series.title}`}
          className={SELECT_STYLES}
        >
          {statuses?.map((status) => (
            <option key={status.id} value={status.id}>
              {status.description}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
};

export default SeriesCard;
