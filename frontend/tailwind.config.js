/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#080D19',
        surface: '#101827',
        card: '#131E30',
        cyan: {
          electric: '#00E5FF',
        },
        royal: {
          blue: '#3867FF',
        },
        ink: {
          primary: '#F5F7FF',
          secondary: '#8994A8',
        },
        status: {
          success: '#23D5A0',
          warning: '#FFB547',
          danger: '#FF4D67',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'Manrope', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(0, 229, 255, 0.14)',
        'glow-sm': '0 0 12px rgba(0, 229, 255, 0.12)',
        'panel': '0 16px 40px -12px rgba(3, 7, 18, 0.72)',
      },
    },
  },
  plugins: [],
};
