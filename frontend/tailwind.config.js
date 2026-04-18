/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        wa: {
          bg: '#efeae2',
          header: '#075e54',
          headerAccent: '#128c7e',
          outgoing: '#d9fdd3',
          incoming: '#ffffff',
          online: '#25d366',
          text: '#111b21',
          sub: '#667781',
          inputBg: '#f0f2f5',
        },
      },
      backgroundImage: {
        'wa-pattern':
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'><circle cx='30' cy='30' r='1.2' fill='%23d9d2c7' opacity='0.5'/></svg>\")",
      },
      keyframes: {
        blink: {
          '0%, 80%, 100%': { opacity: '0.3' },
          '40%': { opacity: '1' },
        },
      },
      animation: {
        'dot-1': 'blink 1.2s infinite 0s',
        'dot-2': 'blink 1.2s infinite 0.2s',
        'dot-3': 'blink 1.2s infinite 0.4s',
      },
    },
  },
  plugins: [],
}
