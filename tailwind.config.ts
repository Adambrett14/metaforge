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
        ink: '#0F172A',
        'ink-secondary': '#475569',
        'ink-muted': '#64748B',
        // Surfaces
        surface: '#FFFFFF',
        'surface-muted': '#F1F5F9',
        base: '#F8FAFC',
        // Borders
        'border-default': '#D9E2EC',
        'border-soft': '#E5EAF1',
        // Brand
        primary: '#111827',
        'primary-hover': '#030712',
        blueprint: '#2563EB',
        'blueprint-soft': '#EFF6FF',
        'forge-amber': '#F59E0B',
        // Status
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
        'focus-ring': '#93C5FD',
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
        card: '0 1px 2px rgba(15, 23, 42, 0.04)',
        'card-md': '0 2px 6px rgba(15, 23, 42, 0.07)',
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
