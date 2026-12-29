import React, { useState } from 'react';
import { AlertIcon, SpinnerIcon } from '../common/Icons.jsx';
import { BUTTON_STYLES, INPUT_STYLES } from '../../styles/buttonStyles.js';
import Modal from '../common/Modal.jsx';

/**
 * LoginModal Component
 * Login con Supabase Auth (email + contraseña).
 * Solo login: el registro de cuentas NO está disponible en el frontend
 * (las cuentas se crean desde el dashboard de Supabase).
 *
 * La app se puede navegar sin sesión; este modal solo aparece cuando
 * el usuario intenta una acción de escritura (crear/editar/borrar).
 */
const LoginModal = ({ show, onSignIn, onClose, error = null }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSignIn(email, password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={show} onClose={onClose} title="Sign in to Ivan's WatchLog">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-500/60 bg-danger-500/10 px-3 py-2.5 text-sm text-paper"
          >
            <AlertIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-danger-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-paper-dim">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            autoComplete="email"
            onChange={(e) => setEmail(e.target.value)}
            className={`${INPUT_STYLES} py-2.5`}
          />
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-paper-dim">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            placeholder="••••••••"
            value={password}
            autoComplete="current-password"
            onChange={(e) => setPassword(e.target.value)}
            className={`${INPUT_STYLES} py-2.5`}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className={BUTTON_STYLES.primary_lg}
          >
            {submitting && <SpinnerIcon className="w-4 h-4 animate-spin" aria-hidden="true" />}
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`${BUTTON_STYLES.secondary} sm:flex-none flex-1 py-2.5 sm:py-3`}
          >
            Cancel
          </button>
        </div>
      </form>

      <p className="text-paper-muted text-xs mt-4 text-center">
        Your session is stored securely on this device
      </p>
    </Modal>
  );
};

export default LoginModal;
