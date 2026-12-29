/**
 * Componente AddItemForm
 * Formulario reutilizable para añadir nuevos items (películas, series, libros, etc)
 */

import React, { useState } from 'react';
import { PlusIcon, SpinnerIcon } from '../common/Icons.jsx';
import { BUTTON_STYLES, INPUT_STYLES } from '../../styles/buttonStyles.js';

const AddItemForm = ({ onAdd, placeholder = 'Movie title...', isInModal = true }) => {
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim()) return;

    setLoading(true);
    try {
      await onAdd(title);
      setTitle('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={isInModal ? '' : 'bg-ink-800 border border-ink-700 rounded-xl p-3 sm:p-4 md:p-6 w-full'}>
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="add-item-title" className="sr-only">
          Title
        </label>
        <input
          id="add-item-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={placeholder}
          disabled={loading}
          className={`${INPUT_STYLES} flex-1 py-2.5`}
        />
        <button
          type="submit"
          disabled={loading || !title.trim()}
          className={`${BUTTON_STYLES.primary} w-full sm:w-auto py-2.5 sm:py-2.5`}
        >
          {loading ? (
            <SpinnerIcon className="w-4 sm:w-5 h-4 sm:h-5 animate-spin" aria-hidden="true" />
          ) : (
            <PlusIcon className="w-4 sm:w-5 h-4 sm:h-5" aria-hidden="true" />
          )}
          {loading ? 'Adding...' : 'Add'}
        </button>
      </form>
    </div>
  );
};

export default AddItemForm;
