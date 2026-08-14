/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // "Quiet library" palette: warm ivory canvas, cream surfaces, ink text.
        canvas: '#F7F2E9',
        surface: '#FDFBF6',
        'surface-elevated': '#FBF6EC',
        'surface-muted': '#F0E9DB',
        'surface-sunken': '#EDE5D4',
        border: {
          DEFAULT: '#DDD0B8',
          strong: '#C7B896',
        },
        ink: {
          900: '#2A241C',
          700: '#514738',
          500: '#7C7160',
          400: '#9C9280',
          300: '#C2B9A7',
        },
        // Primary accent: muted sage/olive — natural, academic, calm.
        accent: {
          DEFAULT: '#5B6B47',
          hover: '#495639',
          subtle: '#E9ECDE',
          text: '#3E4A31',
        },
        // Secondary tone, same family as accent — used for positive/growth signals.
        sage: {
          DEFAULT: '#66765A',
          subtle: '#EBEEE3',
          text: '#4E5C45',
        },
        // Muted blue-gray, used for informational (non-action) signals.
        info: {
          DEFAULT: '#4C6577',
          subtle: '#E7EEF0',
          text: '#374E5E',
        },
        // Tertiary accent: soft terracotta, used sparingly for emphasis
        // (active nav mark, priority flags) — never as a primary CTA color.
        terracotta: {
          DEFAULT: '#B06A4C',
          subtle: '#F4E7DE',
          text: '#8F4F35',
        },
        positive: {
          DEFAULT: '#5C7A4E',
          subtle: '#EBEFE4',
        },
        warning: {
          DEFAULT: '#A66A2E',
          subtle: '#F5EADB',
        },
        danger: {
          DEFAULT: '#A24734',
          subtle: '#F5E5E0',
        },
      },
      fontFamily: {
        serif: ['ui-serif', 'Georgia', 'Cambria', 'Times New Roman', 'Times', 'serif'],
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'Liberation Mono', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgba(42, 36, 28, 0.04)',
        paper: '0 2px 6px -2px rgba(42, 36, 28, 0.08), 0 1px 2px -1px rgba(42, 36, 28, 0.05)',
        lift: '0 8px 20px -6px rgba(42, 36, 28, 0.14), 0 2px 6px -2px rgba(42, 36, 28, 0.06)',
      },
      borderRadius: {
        sm: '5px',
        md: '8px',
        lg: '12px',
        xl: '18px',
      },
      maxWidth: {
        prose: '68ch',
      },
      keyframes: {
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'slide-up': { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'lift-in': { '0%': { opacity: '0', transform: 'translateY(4px) scale(0.99)' }, '100%': { opacity: '1', transform: 'translateY(0) scale(1)' } },
        'scale-in': { '0%': { opacity: '0', transform: 'scale(0.98)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        'slide-up': 'slide-up 0.25s ease-out',
        'lift-in': 'lift-in 0.2s ease-out',
        'scale-in': 'scale-in 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
        shimmer: 'shimmer 1.8s ease-in-out infinite',
      },
      transitionTimingFunction: {
        calm: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
