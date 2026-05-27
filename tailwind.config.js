/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        petroleo: '#1F3C53',
        terracota: '#C37141',
        arena: '#F0EBE3',
        venta: '#2E7D52',
        ventaSoft: '#DFF0E8',
        prueba: '#BA7517',
        pruebaSoft: '#FFF2C5',
        noventa: '#993C1D',
        noventaSoft: '#F8D7CC',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
