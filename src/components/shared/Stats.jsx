/**
 * Componente Stats
 * Muestra estadísticas de películas por estado
 * Las tarjetas son clickables para filtrar por ese estado
 *
 * - movies: array de todas las películas
 * - statuses: array de estados disponibles
 * - filterStatus: estado actualmente filtrado ('all' o id)
 * - onFilterChange: callback cuando se cambia el filtro
 */

import React from 'react';
import { ELEMENT_STYLES } from '../../styles/buttonStyles.js';

const Stats = ({ movies, statuses, filterStatus = 'all', onFilterChange }) => {
  const handleClick = (statusId) => {
    const statusIdString = statusId.toString();
    if (filterStatus === statusIdString) {
      onFilterChange('all');
    } else {
      onFilterChange(statusIdString);
    }
  };

  const gridColsClass = statuses.length === 4
    ? 'grid-cols-2 lg:grid-cols-4'
    : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-3';

  if (statuses.length === 0) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="rounded-xl border border-ink-700 bg-ink-800 p-3 sm:p-4">
            <div className="h-4 sm:h-5 w-16 rounded bg-ink-700" />
            <div className="h-7 sm:h-8 w-10 rounded bg-ink-700" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid ${gridColsClass} gap-2 sm:gap-3 md:gap-4`}>
      {statuses.map((status) => {
        const count = movies.filter((m) => m.status_id === status.id).length;
        const isSelected = filterStatus === status.id.toString();

        return (
          <button
            key={status.id}
            type="button"
            onClick={() => handleClick(status.id)}
            aria-pressed={isSelected}
            className={`${ELEMENT_STYLES.cardBase} rounded-xl p-3 sm:p-4 transition ${
              isSelected ? ELEMENT_STYLES.selected : ELEMENT_STYLES.unselected
            }`}
          >
            <div className={`text-xs sm:text-sm ${
              isSelected ? ELEMENT_STYLES.textSelected : ELEMENT_STYLES.textUnselected
            }`}>
              {status.description}
            </div>
            <div className={`text-xl sm:text-2xl md:text-3xl font-bold ${isSelected ? 'text-ink-950' : 'text-paper'}`}>
              {count}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default Stats;
