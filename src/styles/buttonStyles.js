/**
 * Estilos de botones centralizados (tokens de diseño)
 * Paleta semántica:
 * - Accent (ámbar marquesina): acción principal
 * - Danger (coral): acciones destructivas / alertas
 * - Tinta + borde: acciones secundarias
 */

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900';

const DISABLED = 'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg transition font-semibold whitespace-nowrap';

export const BUTTON_STYLES = {
  primary: `${BASE} px-4 py-2 bg-accent-400 hover:bg-accent-300 active:bg-accent-500 text-ink-950 text-sm sm:text-base ${FOCUS_RING} ${DISABLED}`,
  primary_sm: `${BASE} px-3 py-1.5 sm:px-4 sm:py-2 bg-accent-400 hover:bg-accent-300 active:bg-accent-500 text-ink-950 text-xs sm:text-sm ${FOCUS_RING} ${DISABLED}`,
  primary_lg: `${BASE} flex-1 px-4 py-2.5 sm:py-3 bg-accent-400 hover:bg-accent-300 active:bg-accent-500 text-ink-950 text-sm sm:text-base ${FOCUS_RING} ${DISABLED}`,

  secondary: `${BASE} px-4 py-2 bg-ink-800 border border-ink-500 hover:bg-ink-700 hover:border-ink-400 active:bg-ink-600 text-paper text-sm sm:text-base ${FOCUS_RING} ${DISABLED}`,
  secondary_lg: `${BASE} px-4 py-2 sm:px-5 sm:py-2.5 bg-ink-800 border border-ink-500 hover:bg-ink-700 hover:border-ink-400 active:bg-ink-600 text-paper font-medium text-sm sm:text-base ${FOCUS_RING} ${DISABLED}`,

  danger: `${BASE} px-4 py-2 bg-danger-500 hover:bg-danger-600 active:bg-danger-600 text-ink-950 text-sm sm:text-base ${FOCUS_RING} ${DISABLED}`,
  dangerOutline: `${BASE} px-4 py-2 bg-transparent border border-danger-500/50 hover:bg-danger-500/10 active:bg-danger-500/20 text-danger-400 text-sm sm:text-base ${FOCUS_RING} ${DISABLED}`,
  danger_icon: `inline-flex items-center justify-center p-2 bg-danger-500 hover:bg-danger-600 active:bg-danger-600 text-ink-950 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900 ${DISABLED}`,

  icon: `inline-flex items-center justify-center p-2 rounded-lg text-paper-muted hover:text-paper hover:bg-ink-700 active:bg-ink-600 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900 ${DISABLED}`,

  selected: 'bg-accent-400 border-2 border-accent-300',
  unselected: 'bg-ink-800 hover:bg-ink-700 border-2 border-ink-600',
};

/**
 * Estados de elementos
 */
export const ELEMENT_STYLES = {
  cardBase: `rounded-xl p-4 text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-900`,
  selected: 'bg-accent-400 border-2 border-accent-300',
  unselected: 'bg-ink-800 hover:bg-ink-700 border-2 border-ink-600',
  textSelected: 'text-ink-900 font-semibold',
  textUnselected: 'text-paper-muted',
};

export const INPUT_STYLES =
  'w-full bg-ink-700 border border-ink-600 text-paper placeholder:text-paper-muted/70 rounded-lg px-3 py-2 text-base sm:text-sm transition focus:outline-none focus:border-accent-400 focus:ring-2 focus:ring-accent-400/40 disabled:opacity-50';
