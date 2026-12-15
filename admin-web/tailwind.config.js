/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gray: {
          50: '#f8f7f8', 100: '#f1eff1', 200: '#e7e4e8', 300: '#dad5dd',
          400: '#938b98', 500: '#746d7b', 600: '#5e5868', 700: '#403949',
          800: '#342e3a', 900: '#211d27', 950: '#16131a',
        },
        primary: {
          950: '#420e28',
          50: '#FDF2F6',
          100: '#FCE7EF',
          200: '#F9C9DB',
          300: '#F3A0C0',
          400: '#E96A9A',
          500: '#D9467A',
          600: '#b51a55',
          700: '#971444',
          800: '#681C35',
          900: '#4A234B',
        },
        accent: {
          50: '#FDF2F6',
          100: '#FCE7EF',
          200: '#F9C9DB',
          300: '#F3A0C0',
          400: '#E96A9A',
          500: '#b51a55',
          600: '#971444',
          700: '#681C35',
          800: '#4A234B',
          900: '#281121',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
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
