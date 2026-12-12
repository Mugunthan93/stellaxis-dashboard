/** @type {import('tailwindcss').Config} */
// Tokens from DESIGN.md. Components use these names, never raw hex.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: { 50: '#ECF6F2', 100: '#D3EBE1', 600: '#0B6E4F', 700: '#08573E' }, canvas: '#FAFAF9' },
      fontFamily: { sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'] },
      borderRadius: { DEFAULT: '8px' },
      maxWidth: { page: '1120px' },
    },
  },
  plugins: [],
}
