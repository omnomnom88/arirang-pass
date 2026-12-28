// For screenshots only: the app's dev server as a player with reduced motion sees it, where a
// plucked string stays lit and its line is held at the widest point of the swing.
// Run: npx vite --config scripts/preview/reduced-motion.config.mjs
import { defineConfig, mergeConfig } from 'vite';
import holdPluck from './hold-pluck.config.mjs';

export default mergeConfig(
  holdPluck,
  defineConfig({
    plugins: [
      {
        name: 'reduced-motion',
        enforce: 'pre',
        // The screenshot browser has no such preference: apply those rules to every screen.
        transform: (code, id) =>
          id.includes('styles.css') ? code.replace('(prefers-reduced-motion: reduce)', 'all') : null,
        transformIndexHtml: () => [
          { tag: 'style', children: '.line { animation-play-state: paused !important; }', injectTo: 'head' },
        ],
      },
    ],
  }),
);
