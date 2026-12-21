import React from 'react';
import { BUTTON_STYLES } from '../../styles/buttonStyles.js';

const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction, secondary = false }) => (
  <div className="flex flex-col items-center justify-center text-center bg-ink-800 border border-dashed border-ink-600 rounded-2xl px-4 py-10 sm:py-14">
    {Icon && (
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-700 text-accent-400">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
    )}
    <h2 className="font-display text-xl sm:text-2xl text-paper">{title}</h2>
    {description && (
      <p className="mt-2 max-w-md text-sm text-paper-muted">{description}</p>
    )}
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className={`mt-6 ${secondary ? BUTTON_STYLES.secondary : BUTTON_STYLES.primary}`}
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;
