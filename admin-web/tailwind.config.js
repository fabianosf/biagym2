/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#fff0f3',
          100: '#ffe0e8',
          200: '#ffc0d4',
          300: '#ff91b2',
          400: '#ff5288',
          500: '#ff2060',
          600: '#f00050',
          700: '#cc0043',
          800: '#a8003d',
          900: '#8f0039',
          950: '#500019',
        },
        brand: {
          pink: '#E91E8C',
          coral: '#FF6B6B',
          purple: '#7C3AED',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
