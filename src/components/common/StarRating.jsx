/**
 * Rating interactivo accesible (0.5–5 en pasos de 0.5).
 * - Puntero: clic en mitad izquierda = media estrella, derecha = estrella completa.
 * - Teclado: slider con flechas (izquierda/derecha ±0.5), Home = 0, End = 5.
 */

import React from 'react';
import { StarIcon as Star } from './Icons.jsx';
import { getRatingText } from '../../utils/ratingUtils.js';

export const StarRating = ({
  rating = 0,
  hoverRating = 0,
  isPending = false,
  onRate,
  onHover,
  showText = true,
  pendingMessage = null,
  label = 'Rating',
}) => {
  const displayRating = hoverRating || rating;

  const valueFromPointer = (starNumber, event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    return clickX < rect.width / 2 ? starNumber - 0.5 : starNumber;
  };

  const handlePointerMove = (starNumber, event) => {
    if (isPending || !onHover) return;
    onHover(valueFromPointer(starNumber, event));
  };

  const handleClick = (starNumber, event) => {
    if (isPending || !onRate) return;
    onRate(valueFromPointer(starNumber, event));
  };

  const handleKeyDown = (event) => {
    if (isPending || !onRate) return;
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(5, rating + 0.5);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(0, rating - 0.5);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = 5;
    if (next === null) return;
    event.preventDefault();
    if (next > 0) onRate(next);
  };

  return (
    <div className="flex flex-col gap-1">
      <div
        role="slider"
        tabIndex={isPending ? -1 : 0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={rating}
        aria-valuetext={rating > 0 ? `${rating} out of 5 — ${getRatingText(rating)}` : 'Not rated'}
        aria-disabled={isPending}
        onKeyDown={handleKeyDown}
        onMouseLeave={() => onHover?.(0)}
        className={`inline-flex w-fit gap-0.5 rounded-md ${
          isPending
            ? 'cursor-not-allowed opacity-50'
            : 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-800'
        }`}
      >
        {[1, 2, 3, 4, 5].map((starNumber) => (
          <span
            key={starNumber}
            onMouseMove={(event) => handlePointerMove(starNumber, event)}
            onClick={(event) => handleClick(starNumber, event)}
            className={`relative flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 ${
              !isPending ? 'transition hover:scale-110' : ''
            }`}
          >
            <Star className="w-4 h-4 text-ink-500" aria-hidden="true" />
            {starNumber <= displayRating ? (
              <Star className="absolute w-4 h-4 fill-accent-400 text-accent-400" aria-hidden="true" />
            ) : starNumber - 0.5 === displayRating ? (
              <span className="absolute left-0 top-0 h-full w-1/2 overflow-hidden flex items-center">
                <Star className="w-4 h-4 flex-shrink-0 fill-accent-400 text-accent-400" aria-hidden="true" />
              </span>
            ) : null}
          </span>
        ))}
      </div>
      {showText && rating > 0 && (
        <span className="text-xs text-paper-dim font-medium">
          {getRatingText(rating)}
        </span>
      )}
      {pendingMessage && isPending && (
        <span className="text-xs text-paper-muted italic">
          {pendingMessage}
        </span>
      )}
    </div>
  );
};
