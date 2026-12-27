/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Fredoka', 'Nunito', 'system-ui', 'sans-serif'],
        body: ['Nunito', 'Fredoka', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: '#FFF9F0',
        skycard: '#EBF5FF',
        mintcard: '#E8FBF5',
        berrycard: '#FFF0F3',
        sunyellow: '#FCBF49',
      },
      boxShadow: {
        toy: '0 4px 0 0 rgba(15, 23, 42, 0.14)',
        'toy-lg': '0 6px 0 0 rgba(15, 23, 42, 0.16)',
        'toy-pressed': '0 2px 0 0 rgba(15, 23, 42, 0.14)',
      },
    },
  },
  plugins: [],
}
