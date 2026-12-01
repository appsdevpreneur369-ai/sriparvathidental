import type { Config } from 'tailwindcss';
import brand from './content/brand.json';

// Every colour is a CSS variable generated from content/brand.json (src/lib/theme.ts). Never hard-code a hex in a component.
const colors = Object.fromEntries(Object.keys(brand.colors).map((k) => [k, `rgb(var(--c-${k}) / <alpha-value>)`]));

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    screens: { xs: '400px', sm: '640px', md: '768px', lg: '1024px', xl: '1280px' },
    extend: {
      colors,
      fontFamily: { heading: ['var(--font-heading)'], body: ['var(--font-body)'] },
      borderRadius: { brand: 'var(--radius)', blob: '2.5rem 2.5rem 2.5rem 0.75rem' },
      maxWidth: { site: '78rem', prose: '42rem' },
      boxShadow: {
        soft: '0 1px 2px rgb(var(--c-navy) / 0.05), 0 10px 30px -14px rgb(var(--c-navy) / 0.18)',
        lift: '0 2px 6px rgb(var(--c-navy) / 0.06), 0 24px 48px -20px rgb(var(--c-primaryDeep) / 0.38)',
        glow: '0 12px 32px -12px rgb(var(--c-cta) / 0.75)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
        drift: { '0%,100%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(0,-8px,0)' } },
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'zoom-in': { from: { opacity: '0', transform: 'scale(.96)' }, to: { opacity: '1', transform: 'none' } },
        kenburns: { from: { transform: 'scale(1)' }, to: { transform: 'scale(1.09)' } },
        progress: { from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(1)' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        aurora: { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(5%,-4%,0) scale(1.12)' } },
      },
      animation: {
        'fade-up': 'fade-up .6s cubic-bezier(.2,.7,.2,1) both',
        drift: 'drift 7s ease-in-out infinite',
        shimmer: 'shimmer 1.6s linear infinite',
        'fade-in': 'fade-in .45s ease-out both',
        'zoom-in': 'zoom-in .5s cubic-bezier(.2,.7,.2,1) both',
        kenburns: 'kenburns 7s ease-out both',
        progress: 'progress linear both',
        marquee: 'marquee 46s linear infinite',
        aurora: 'aurora 14s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;
