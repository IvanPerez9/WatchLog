import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { BUTTON_STYLES } from '../../styles/buttonStyles.js';

const ErrorBanner = ({ message, onRetry, className = '' }) => (
  <div
    role="alert"
    className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-danger-500/60 bg-danger-500/10 px-4 py-3 ${className}`}
  >
    <div className="flex items-start gap-2.5">
      <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-danger-400" aria-hidden="true" />
      <p className="text-sm text-paper">{message}</p>
    </div>
    {onRetry && (
      <button type="button" onClick={onRetry} className={`${BUTTON_STYLES.secondary} py-1.5 px-3 text-sm self-start sm:self-auto`}>
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Retry
      </button>
    )}
  </div>
);

export default ErrorBanner;
