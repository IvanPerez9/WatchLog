import React, { useState } from 'react';
import { X } from 'lucide-react';
import { BUTTON_STYLES } from '../../styles/buttonStyles.js';

/**
 * LoginModal Component
 * Login con Supabase Auth (email + contraseña).
 *
 * Props:
 *   show      - mostrar u ocultar
 *   forced    - true cuando no hay sesión: sin botón de cerrar
 *   onSignIn  - async (email, password, mode) → mode: 'sign-in' | 'sign-up'
 *   onClose    - cerrar el modal (solo si no es forced)
 */
const LoginModal = ({ show, forced = false, onSignIn, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('sign-in');
  const [submitting, setSubmitting] = useState(false);

  if (!show) return null;

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSignIn(email, password, mode);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3">
      <div className="bg-slate-800 rounded-lg p-4 sm:p-6 md:p-8 w-full max-w-md">
        <div className="flex justify-between items-start sm:items-center mb-4 sm:mb-6 gap-4">
          <h2 className="text-lg sm:text-xl font-semibold text-white">
            {mode === 'sign-in' ? 'Sign in to WatchLog' : 'Create your account'}
          </h2>
          {!forced && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition flex-shrink-0"
            >
              <X size={20} className="sm:w-6 sm:h-6" />
            </button>
          )}
        </div>

        <div className="space-y-3 sm:space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            autoComplete="email"
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-slate-700 text-white p-2 sm:p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit();
            }}
            className="w-full bg-slate-700 text-white p-2 sm:p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />

          <div className="flex gap-2 flex-col sm:flex-row">
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className={`${BUTTON_STYLES.primary_lg} text-center disabled:opacity-60`}
            >
              {submitting
                ? 'Wait...'
                : mode === 'sign-in'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
            {!forced && (
              <button
                onClick={onClose}
                className="px-3 sm:px-4 py-2 sm:py-3 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition text-sm flex-1 sm:flex-none text-center"
              >
                Cancel
              </button>
            )}
          </div>

          <button
            onClick={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
            className="w-full text-blue-400 hover:text-blue-300 text-xs sm:text-sm transition"
          >
            {mode === 'sign-in'
              ? "Don't have an account? Create one"
              : 'Already have an account? Sign in'}
          </button>
        </div>

        <p className="text-slate-400 text-xs mt-3 sm:mt-4 text-center">
          Tu sesión se guarda de forma segura en este dispositivo
        </p>
      </div>
    </div>
  );
};

export default LoginModal;
