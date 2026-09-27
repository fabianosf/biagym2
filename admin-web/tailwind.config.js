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
          50: '#FDF2F6',
          100: '#FCE7EF',
          200: '#F9C9DB',
          300: '#F3A0C0',
          400: '#E96A9A',
          500: '#D9467A',
          600: '#C52F68',
          700: '#A82F62',
          800: '#681C35',
          900: '#4A234B',
        },
        accent: {
          50: '#FDF2F6',
          100: '#FCE7EF',
          200: '#F9C9DB',
          300: '#F3A0C0',
          400: '#E96A9A',
          500: '#C52F68',
          600: '#A82F62',
          700: '#681C35',
          800: '#4A234B',
          900: '#281121',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '1rem',
        button: '0.75rem',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06)',
      },
    },
  },
  plugins: [],
  darkMode: 'class',
}
