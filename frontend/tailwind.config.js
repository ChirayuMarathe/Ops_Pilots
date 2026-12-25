/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Stark Black · Pure White · Electric Neon palette
        canvas: '#050507',
        base: '#050507',
        background: '#050507',
        surface: '#0C0D12',
        card: '#0C0D12',
        elevated: '#14161F',
        cardLight: '#14161F',
        hoverSurface: '#1C1F2B',
        border: 'rgba(255, 255, 255, 0.09)',
        borderStrong: 'rgba(255, 255, 255, 0.18)',
        muted: '#8B95A7',
        secondary: '#B4BDC9',
        neon: '#00F0FF',
        lime: '#A3E635',
        accent: '#00F0FF',
        accentHover: '#5FF5FF',
        primary: {
          DEFAULT: '#00F0FF',
          hover: '#5FF5FF',
          foreground: '#050507',
        },
      },
      fontFamily: {
        display: ['"Archivo"', '"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.55)',
        elevation: '0 12px 32px -8px rgba(0, 0, 0, 0.72)',
        neon: '0 0 0 1px rgba(0, 240, 255, 0.35), 0 8px 24px -8px rgba(0, 240, 255, 0.25)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
    },
  },
  plugins: [],
}
