import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Text
        ink: '#241638',
        'ink-secondary': '#5B2A86',
        'ink-muted': '#7B668E',
        // Surfaces
        surface: '#FFF9FC',
        'surface-muted': '#FFF3F8',
        base: '#F8F0FF',
        // Borders
        'border-default': '#D8B8F0',
        'border-soft': '#E9D7F5',
        // Brand / primary
        primary: '#5B2A86',
        'primary-hover': '#3B245C',
        blueprint: '#5B2A86',
        'blueprint-soft': '#F0E6FF',
        'forge-amber': '#F6A98F',
        // Arcane accents
        'rose-glow': '#D96BAF',
        'sunset-peach': '#F6A98F',
        'soft-lavender': '#E9D7F5',
        'mist-pink': '#FFF3F8',
        'fog-white': '#FFF9FC',
        'muted-mauve': '#7B668E',
        'magic-cyan': '#8EE7F2',
        'deep-plum': '#241638',
        'twilight-purple': '#3B245C',
        'royal-violet': '#5B2A86',
        // Status
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
        'focus-ring': '#C4A8E8',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        'mono-sm': ['13px', { lineHeight: '20px' }],
      },
      borderRadius: {
        sm: '8px',
        md: '10px',
        lg: '14px',
        xl: '18px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(91, 42, 134, 0.08)',
        'card-md': '0 3px 10px rgba(91, 42, 134, 0.12)',
        'glow-violet': '0 0 0 3px rgba(91, 42, 134, 0.25)',
      },
      maxWidth: {
        shell: '1120px',
        content: '760px',
        rail: '320px',
      },
    },
  },
  plugins: [],
};

export default config;
