// For screenshots only: the app's dev server, where a plucked string stays lit.
// A pluck lasts 450 ms, shorter than the wait before a screenshot is taken.
// Run: npx vite --config scripts/preview/hold-pluck.config.mjs
import { defineConfig } from 'vite';

const holdPluck = `
  const later = window.setTimeout.bind(window);
  window.setTimeout = (run, ms, ...args) => (ms === 450 ? 0 : later(run, ms, ...args));
`;

export default defineConfig({
  plugins: [
    {
      name: 'hold-pluck',
      transformIndexHtml: () => [{ tag: 'script', children: holdPluck, injectTo: 'head-prepend' }],
    },
  ],
});
