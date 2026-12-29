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
          950: '#0b0a08',
          900: '#15130f',
          850: '#1c1914',
          800: '#24211b',
          700: '#373229',
          600: '#4a4438',
          500: '#665e4f',
          400: '#8f8673',
        },
        paper: {
          DEFAULT: '#f8f4e9',
          dim: '#e0d9c8',
          muted: '#bcb4a2',
        },
        accent: {
          300: '#ffd98a',
          400: '#f2b84b',
          500: '#db9a2f',
          600: '#b97b20',
        },
        danger: {
          400: '#ff9b8a',
          500: '#ff705c',
          600: '#e85441',
        },
      },
      fontFamily: {
        sans: ['"Atkinson Hyperlegible"', 'Segoe UI', 'sans-serif'],
        display: ['Marcellus', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 12px 32px -16px rgba(0, 0, 0, 0.7)',
      },
    },
  },
  plugins: [],
};
