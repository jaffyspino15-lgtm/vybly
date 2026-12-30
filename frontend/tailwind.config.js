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
          ink: '#1E1A1D',
          charcoal: '#2F292D',
          muted: '#6C6369',
          subtle: '#948B90',
          ivory: '#FAF8F5',
          cream: '#FDFCFA',
          blush: '#F4ECEE',
          'blush-deep': '#E8D8DD',
          plum: '#5A4256',
          'plum-deep': '#473344',
          'plum-soft': '#EFE8ED',
          border: '#E6DFDA',
          'border-strong': '#CFC4BC',
          champagne: '#B79F8D',
          // Legacy semantic aliases mapped harmoniously so existing classes look refined
          lavender: '#D8CDD6',
          lilac: '#EFE8ED',
          pink: '#E8D8DD',
          rose: '#9E6E7F',
          mint: '#CFDAD3',
          sky: '#D6DFE6',
          butter: '#EFE6D5',
          peach: '#EDE0D6',
          pearl: '#FAF8F5',
        },
      },
      boxShadow: {
        glass: '0 2px 12px -2px rgba(30, 26, 29, 0.05)',
        card: '0 4px 20px -10px rgba(30, 26, 29, 0.08)',
        glow: '0 12px 36px -18px rgba(90, 66, 86, 0.14)',
        pill: '0 4px 14px -4px rgba(30, 26, 29, 0.18)',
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
