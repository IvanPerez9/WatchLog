/**
 * Componente Export
 * Permite exportar películas en CSV o JSON
 */

import React from 'react';
import { JsonFileIcon, SheetFileIcon } from '../common/Icons.jsx';
import { exportToCSV, exportToJSON } from '../../utils/exportUtils.js';
import { BUTTON_STYLES } from '../../styles/buttonStyles.js';
import Modal from '../common/Modal.jsx';

const Export = ({ movies, onClose, viewMode = 'movies', notify }) => {
  const contentType = viewMode === 'movies' ? 'movies' : viewMode === 'series' ? 'series' : 'books';
  const isEmpty = !movies || movies.length === 0;

  const handleExportCSV = () => {
    exportToCSV(movies);
    notify?.(`Exported ${movies.length} ${contentType} as CSV.`);
    onClose();
  };

  const handleExportJSON = () => {
    exportToJSON(movies);
    notify?.(`Exported ${movies.length} ${contentType} as JSON.`);
    onClose();
  };

  return (
    <Modal open onClose={onClose} title="Export Library">
      {isEmpty ? (
        <>
          <p className="text-paper-dim mb-5 text-sm sm:text-base">No {contentType} to export.</p>
          <button type="button" onClick={onClose} className={`${BUTTON_STYLES.secondary} w-full`}>
            Close
          </button>
        </>
      ) : (
        <>
          <p className="text-paper-dim mb-4 sm:mb-6 text-sm sm:text-base">
            Export your {movies.length} {contentType}:
          </p>

          <div className="space-y-2 sm:space-y-3">
            <button type="button" onClick={handleExportCSV} className={`${BUTTON_STYLES.primary} w-full`}>
              <SheetFileIcon className="w-5 h-5" aria-hidden="true" />
              Export CSV
            </button>
            <button type="button" onClick={handleExportJSON} className={`${BUTTON_STYLES.secondary} w-full`}>
              <JsonFileIcon className="w-5 h-5" aria-hidden="true" />
              Export JSON
            </button>
          </div>
        </>
      )}
    </Modal>
  );
};

export default Export;
