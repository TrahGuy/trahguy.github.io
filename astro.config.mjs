// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://trahguy.github.io',
  trailingSlash: 'always',
  vite: {
    build: {
      // The browsers the CSS minifier writes for: Vite's own default, "baseline widely available". Astro builds for
      // esnext, and with no browser named the minifier folds animation-timeline into the animation shorthand, which
      // Chrome rejects whole: the pop-in never ran.
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'],
    },
  },
  // The two game fonts: unmodified copies of the ones Roblox ships, served as they are. Licences: public/fonts/.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Luckiest Guy',
      cssVariable: '--font-display',
      fallbacks: ['Arial Black', 'sans-serif'],
      options: {
        variants: [{ weight: 400, style: 'normal', display: 'swap', src: ['./src/assets/fonts/LuckiestGuy-Regular.ttf'] }],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Fredoka One',
      cssVariable: '--font-label',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [{ weight: 400, style: 'normal', display: 'swap', src: ['./src/assets/fonts/FredokaOne-Regular.ttf'] }],
      },
    },
  ],
});
