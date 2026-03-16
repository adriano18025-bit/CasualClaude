/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Brand
        primary:   '#FF1A5E',
        'primary-hover': '#E0004A',
        'primary-dim':   'rgba(255,26,94,0.12)',

        // Backgrounds
        'bg-base':    '#0D0608',   // casi negro con tinte rojo
        'bg-surface': '#150A0F',   // cards / modals
        'bg-elevated':'#1E0F17',   // inputs / hover states
        'bg-overlay': 'rgba(13,6,8,0.85)',

        // Text
        'text-primary':   '#F5EEF1',
        'text-secondary': '#9A8490',
        'text-muted':     '#5C4A53',

        // Borders
        'border-subtle':  'rgba(255,255,255,0.06)',
        'border-medium':  'rgba(255,255,255,0.12)',
        'border-strong':  'rgba(255,26,94,0.4)',

        // Status
        success: '#1DB954',
        warning: '#F59E0B',
        error:   '#EF4444',
      },
      fontFamily: {
        display: ['var(--font-playfair)', 'Georgia', 'serif'],
        body:    ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-xl': ['3.5rem',  { lineHeight: '1.1',  letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-lg': ['2.5rem',  { lineHeight: '1.15', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-md': ['1.875rem',{ lineHeight: '1.2',  letterSpacing: '-0.01em', fontWeight: '600' }],
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #FF1A5E 0%, #C4004A 100%)',
        'gradient-dark':    'linear-gradient(180deg, #150A0F 0%, #0D0608 100%)',
        'gradient-radial':  'radial-gradient(ellipse at top, #1E0F17 0%, #0D0608 60%)',
        'noise':            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E\")",
      },
      boxShadow: {
        'glow-primary': '0 0 40px rgba(255,26,94,0.25)',
        'glow-sm':      '0 0 20px rgba(255,26,94,0.15)',
        'card':         '0 4px 24px rgba(0,0,0,0.4)',
        'card-hover':   '0 8px 40px rgba(0,0,0,0.6)',
      },
      borderRadius: {
        'xl':  '16px',
        '2xl': '24px',
        '3xl': '32px',
      },
      animation: {
        'fade-in':       'fadeIn 0.4s ease forwards',
        'fade-up':       'fadeUp 0.5s ease forwards',
        'fade-up-delay': 'fadeUp 0.5s ease 0.15s forwards',
        'scale-in':      'scaleIn 0.3s ease forwards',
        'pulse-glow':    'pulseGlow 2s ease-in-out infinite',
        'slide-up':      'slideUp 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
      },
      keyframes: {
        fadeIn:    { from: { opacity: '0' },                         to: { opacity: '1' } },
        fadeUp:    { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        scaleIn:   { from: { opacity: '0', transform: 'scale(0.95)' },     to: { opacity: '1', transform: 'scale(1)' } },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(255,26,94,0.2)' },
          '50%':      { boxShadow: '0 0 40px rgba(255,26,94,0.4)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
