import type { Config } from 'tailwindcss';

// Tailwind 3 needs an alpha placeholder for utilities such as bg-success/10.
function color(token: string) {
  return `color-mix(in srgb, var(--color-${token}) calc(<alpha-value> * 100%), transparent)`;
}

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: color('bg'),
        canvas: color('bg'),
        surface: {
          DEFAULT: color('surface'),
          raised: color('surface-raised'),
          strong: color('surface-strong'),
        },
        border: {
          DEFAULT: color('border'),
          strong: color('border-strong'),
        },
        text: {
          DEFAULT: color('text'),
          muted: color('text-muted'),
        },
        primary: {
          DEFAULT: color('primary'),
          hover: color('primary-hover'),
          foreground: color('on-primary'),
        },
        secondary: {
          DEFAULT: color('accent'),
          foreground: color('on-accent'),
        },
        accent: {
          DEFAULT: color('accent'),
          foreground: color('on-accent'),
        },
        highlight: color('highlight'),
        control: color('control'),
        focus: color('focus'),
        success: color('success'),
        warning: color('warning'),
        danger: color('danger'),
        auth: {
          navy: color('auth-navy'),
          'navy-subtle': color('auth-navy-subtle'),
          canvas: color('auth-canvas'),
          accent: color('auth-accent'),
          'on-accent': color('auth-on-accent'),
          border: color('auth-border'),
        },
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        pill: 'var(--radius-pill)',
      },
      fontFamily: {
        display: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-roboto-mono)', 'ui-monospace', 'monospace'],
        'auth-display': ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
        'auth-sans': ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
