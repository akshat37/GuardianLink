import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        danger: {
          DEFAULT: '#D32F2F',
          light: '#EF5350',
          dark: '#B71C1C',
        },
        safe: {
          DEFAULT: '#388E3C',
          light: '#4CAF50',
        },
      },
      animation: {
        pulse_sos: 'pulse_sos 2s ease-in-out infinite',
      },
      keyframes: {
        pulse_sos: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
} satisfies Config;
