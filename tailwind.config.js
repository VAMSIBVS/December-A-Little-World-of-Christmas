/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#050a14',
        frost: '#e8effa',
        cream: '#f5efe6',
        amberwarm: '#f2a65a',
        candle: '#ffd384',
        pine: '#1c3b2c',
        crimson: '#9e2b2b',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
