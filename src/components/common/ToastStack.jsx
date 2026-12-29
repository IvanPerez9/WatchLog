import React from 'react';
import { CheckCircleIcon, AlertIcon, CloseIcon } from './Icons.jsx';

const TOAST_STYLES = {
  success: {
    box: 'border-accent-400/50 bg-ink-800',
    icon: 'text-accent-400',
    Icon: CheckCircleIcon,
  },
  error: {
    box: 'border-danger-500/60 bg-ink-800',
    icon: 'text-danger-400',
    Icon: AlertIcon,
  },
};

const ToastStack = ({ toasts, onDismiss }) => (
  <div
    className="fixed bottom-4 right-4 left-4 sm:left-auto z-[60] flex flex-col gap-2 sm:w-96"
    aria-live="polite"
  >
    {toasts.map((toast) => {
      const { box, icon, Icon } = TOAST_STYLES[toast.type] || TOAST_STYLES.success;
      return (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-3 rounded-xl border ${box} px-4 py-3 shadow-soft`}
        >
          <Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${icon}`} aria-hidden="true" />
          <p className="flex-1 text-sm text-paper">{toast.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-paper-muted hover:text-paper transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300"
          >
            <CloseIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      );
    })}
  </div>
);

export default ToastStack;
