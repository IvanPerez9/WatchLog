/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      screens: {
        xs: '420px',
      },
      colors: {
        ink: {
          950: '#080807',
          900: '#0e0e0c',
          850: '#141412',
          800: '#181816',
          700: '#24231f',
          600: '#32302a',
          500: '#45423a',
          400: '#6b675c',
        },
        paper: {
          DEFAULT: '#f2eee3',
          dim: '#ccc6b8',
          muted: '#969183',
        },
        accent: {
          300: '#f5c96f',
          400: '#e8b04b',
          500: '#d69932',
          600: '#b87f22',
        },
        danger: {
          400: '#ff8a78',
          500: '#ff6b57',
          600: '#e64f3a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'Roboto', 'sans-serif'],
        display: ['"Iowan Old Style"', '"Palatino Linotype"', 'Palatino', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 12px 32px -16px rgba(0, 0, 0, 0.7)',
      },
    },
  },
  plugins: [],
};
