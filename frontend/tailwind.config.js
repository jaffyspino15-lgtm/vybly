/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        accent: ['"Syne"', '"Space Grotesk"', 'sans-serif'],
      },
      colors: {
        vybly: {
          ink: '#1E1B2E',
          muted: '#6B6684',
          lavender: '#C4B5FD',
          lilac: '#E9D5FF',
          pink: '#FBCFE8',
          rose: '#F472B6',
          mint: '#A7F3D0',
          sky: '#BAE6FD',
          butter: '#FDE68A',
          peach: '#FED7AA',
          cream: '#FFF9F5',
          pearl: '#FAF7FF',
        },
      },
      boxShadow: {
        glass: '0 8px 32px -4px rgba(139, 92, 246, 0.12), 0 2px 8px -2px rgba(244, 114, 182, 0.08)',
        card: '0 10px 30px -10px rgba(30, 27, 46, 0.08), 0 2px 10px -2px rgba(196, 181, 253, 0.15)',
        glow: '0 0 40px rgba(196, 181, 253, 0.45), 0 0 80px rgba(251, 207, 232, 0.35)',
        pill: '0 8px 20px -4px rgba(139, 92, 246, 0.30)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      animation: {
        'float-slow': 'float 7s ease-in-out infinite',
        'float-med': 'float 5s ease-in-out infinite',
        'sparkle': 'sparkle 2.8s ease-in-out infinite',
        'shimmer': 'shimmer 2.2s linear infinite',
        'aurora': 'aurora 14s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '50%': { transform: 'translateY(-14px) rotate(2deg)' },
        },
        sparkle: {
          '0%, 100%': { opacity: '0.25', transform: 'scale(0.8) rotate(0deg)' },
          '50%': { opacity: '1', transform: 'scale(1.15) rotate(18deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        aurora: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
    },
  },
  plugins: [],
};
