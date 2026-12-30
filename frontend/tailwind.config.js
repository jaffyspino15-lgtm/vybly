/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        accent: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        vybly: {
          // User-specified exact blush & plum palette
          bg: '#FFF5F7',
          card: '#FCE4EC',
          primary: '#79536B',
          'primary-hover': '#654359',
          accent: '#E8D5F0',
          border: '#D9A5B5',
          'border-strong': '#C58CA0',
          text: '#30242D',
          // Harmonious semantic aliases mapped directly to the exact palette
          ink: '#30242D',
          charcoal: '#4A3845',
          muted: '#654E5E',
          subtle: '#7D6374',
          ivory: '#FFF5F7',
          cream: '#FCE4EC',
          blush: '#FCE4EC',
          'blush-deep': '#E8D5F0',
          plum: '#79536B',
          'plum-deep': '#654359',
          'plum-soft': '#E8D5F0',
          champagne: '#B07D93',
          lavender: '#E8D5F0',
          lilac: '#E8D5F0',
          pink: '#FCE4EC',
          rose: '#79536B',
          mint: '#E8D5F0',
          sky: '#E8D5F0',
          butter: '#FCE4EC',
          peach: '#FCE4EC',
          pearl: '#FFF5F7',
        },
      },
      boxShadow: {
        glass: '0 2px 12px -4px rgba(48, 36, 45, 0.08)',
        card: '0 6px 20px -12px rgba(48, 36, 45, 0.14)',
        glow: '0 10px 30px -14px rgba(121, 83, 107, 0.22)',
        pill: '0 4px 12px -4px rgba(121, 83, 107, 0.28)',
      },
      borderRadius: {
        '4xl': '1rem',
      },
      animation: {
        'float-slow': 'float 8s ease-in-out infinite',
        shimmer: 'shimmer 2.2s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
