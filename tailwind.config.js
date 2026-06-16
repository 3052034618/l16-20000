/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'deep-space': '#0A1628',
        'space-2': '#0D2137',
        'space-3': '#1E3A5F',
        'tech-cyan': '#00D4FF',
        'tech-cyan-dim': '#00A8CC',
        'warn-orange': '#FF8C00',
        'alert-red': '#FF3D57',
        'data-green': '#00E396',
        'heat-yellow': '#FFC107',
        'heat-red': '#FF4757',
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0, 212, 255, 0.3), 0 0 40px rgba(0, 212, 255, 0.1)',
        'glow-orange': '0 0 20px rgba(255, 140, 0, 0.3), 0 0 40px rgba(255, 140, 0, 0.1)',
        'glow-red': '0 0 20px rgba(255, 61, 87, 0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scan-line': 'scanLine 2s linear infinite',
        'float': 'float 3s ease-in-out infinite',
        'blink-orange': 'blinkOrange 1s ease-in-out infinite',
      },
      keyframes: {
        scanLine: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        blinkOrange: {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 20px rgba(255,140,0,0.6)' },
          '50%': { opacity: '0.5', boxShadow: '0 0 10px rgba(255,140,0,0.3)' },
        },
      },
      backgroundImage: {
        'grid-pattern': "linear-gradient(rgba(0,212,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.06) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};
