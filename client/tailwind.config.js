/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Source Sans 3"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#F0F6FF',
          100: '#DCE9FE',
          500: '#1F6FEB',
          600: '#0056D2',
          700: '#00419E',
        },
      },
    },
  },
  plugins: [],
};
