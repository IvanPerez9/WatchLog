import React, { useState } from 'react';
import { TrashIcon } from './Icons.jsx';

/**
 * Póster con fallback accesible y botón de eliminar.
 * En móvil el botón es siempre visible (no depende de hover);
 * en escritorio aparece al hacer hover o al recibir foco.
 */
const Poster = ({ src, alt, priority = false, fallback: Fallback, onDelete, deleteLabel }) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div className="aspect-[2/3] bg-ink-700 relative overflow-hidden">
      {showImage && (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className="w-full h-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
      {!showImage && (
        <div className="absolute inset-0 flex items-center justify-center text-ink-500">
          <Fallback className="w-10 h-10 sm:w-12 sm:h-12" aria-hidden="true" />
        </div>
      )}
      {onDelete && (
        <div className="absolute inset-0 flex items-start justify-end p-2 sm:items-center sm:justify-center sm:p-0 sm:bg-ink-950/0 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 sm:group-hover:bg-ink-950/70 sm:group-focus-within:bg-ink-950/70 sm:focus-within:opacity-100 transition">
          <button
            type="button"
            onClick={onDelete}
            aria-label={deleteLabel}
            className="p-2 bg-danger-500 hover:bg-danger-600 active:bg-danger-600 text-ink-950 rounded-full shadow-soft transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900"
          >
            <TrashIcon className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Poster;
