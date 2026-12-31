import type { Config } from 'tailwindcss';

// Tailwind 3 needs an alpha placeholder for utilities such as bg-success/10.
function color(token: string) {
  return `color-mix(in srgb, var(--color-${token}) calc(<alpha-value> * 100%), transparent)`;
}

const config: Config = {
  content: {
    relative: true,
    files: [
      './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
      './src/components/**/*.{js,ts,jsx,tsx,mdx}',
      './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
  },
  theme: {
    extend: {
      colors: {
        'primary-container': color('primary-container'),
        'on-primary-container': color('on-primary-container'),
        'secondary-container': color('secondary-container'),
        'on-secondary-container': color('on-secondary-container'),
        'tertiary-container': color('tertiary-container'),
        'on-tertiary-container': color('on-tertiary-container'),
        'surface-low': color('surface-low'),
        'error-container': color('error-container'),
        'on-error-container': color('on-error-container'),
        'on-error': color('on-error'),
        paper: 'var(--paper)',
        scrim: color('scrim'),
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
          DEFAULT: color('secondary'),
          foreground: color('on-secondary'),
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
      fontSize: Object.fromEntries(
        ['display', 'headline', 'title', 'body', 'label'].flatMap((role) =>
          ['lg', 'md', 'sm'].map((size) => {
            const name = 'md-' + role + '-' + size;
            return [
              name,
              [
                'var(--' + name + ')',
                {
                  lineHeight: 'var(--' + name + '-line)',
                  fontWeight: role === 'label' || role === 'title' ? '600' : '400',
                  letterSpacing: role === 'display' ? '-0.035em' : 'normal',
                },
              ],
            ];
          }),
        ),
      ),
      boxShadow: Object.fromEntries(
        [0, 1, 2, 3, 4, 5].map((n) => ['level-' + n, 'var(--elevation-' + n + ')']),
      ),
      transitionTimingFunction: { spring: 'var(--ease-spring)', standard: 'var(--ease-standard)' },
      borderRadius: {
        '2xl': 'var(--radius-2xl)',
        '3xl': 'var(--radius-3xl)',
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
