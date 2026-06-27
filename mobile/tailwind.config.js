/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './lib/**/*.{js,jsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#000000',
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
        star: '#FBBF24',
        discount: '#EF4444',
      },
      borderRadius: {
        card: 16,
        button: 12,
        chip: 999,
        input: 12,
      },
    },
  },
};
