/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B0E11',
        surface: '#12171D',
        card: '#161C23',
        border: {
          subtle: '#232C36',
          strong: '#303C49',
        },
        emerald: {
          dubai: '#00734B',
          bright: '#109868',
        },
        gold: {
          dubai: '#C8A252',
          light: '#D9BC7A',
        },
        ink: {
          primary: '#F2F4F6',
          secondary: '#9AA6B2',
          muted: '#6B7785',
        },
        status: {
          success: '#16A36E',
          warning: '#D49B38',
          danger: '#D64545',
          info: '#5B8DB8',
        },
      },
      fontFamily: {
        display: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        arabic: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        panel: '0 10px 28px -12px rgba(0, 0, 0, 0.65)',
        'panel-sm': '0 4px 12px -4px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
};
