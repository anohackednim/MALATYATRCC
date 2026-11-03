/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: '#efbc4b',
        'gold-dim': '#efbc4b55',
        red: '#e40615',
        dark: '#0f0f0f',
        darker: '#080808',
        surface: '#141414',
        border: '#1e1e1e',
        muted: '#555555',
      },
    },
  },
  plugins: [],
};
