import React, { useState } from 'react';
import { X } from 'lucide-react';
import { BUTTON_STYLES } from '../../styles/buttonStyles.js';

/**
 * LoginModal Component
 * Login con Supabase Auth (email + contraseña).
 * Solo login: el registro de cuentas NO está disponible en el frontend
 * (las cuentas se crean desde el dashboard de Supabase).
 *
 * Props:
 *   show      - mostrar u ocultar
 *   forced    - true cuando no hay sesión: sin botón de cerrar
 *   onSignIn  - async (email, password)
 *   onClose    - cerrar el modal (solo si no es forced)
 */
const LoginModal = ({ show, forced = false, onSignIn, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!show) return null;

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSignIn(email, password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3">
      <div className="bg-slate-800 rounded-lg p-4 sm:p-6 md:p-8 w-full max-w-md">
        <div className="flex justify-between items-start sm:items-center mb-4 sm:mb-6 gap-4">
          <h2 className="text-lg sm:text-xl font-semibold text-white">Sign in to WatchLog</h2>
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
            autoComplete="current-password"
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
              {submitting ? 'Wait...' : 'Sign In'}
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
        </div>

        <p className="text-slate-400 text-xs mt-3 sm:mt-4 text-center">
          Tu sesión se guarda de forma segura en este dispositivo
        </p>
      </div>
    </div>
  );
};

export default LoginModal;
