// For screenshots only: the app's dev server, where /?hits=missed or /?hits=all plays big notes by
// itself once Play is pressed. The run is silent and its clock stands still, set by hand to each
// note's time, so the painting is the same in every screenshot.
// Run: npx vite --config scripts/preview/painting.config.mjs
import { defineConfig } from 'vite';

const holdClock = `
  if (new URLSearchParams(location.search).has('hits')) {
    window.previewTime = 1000;
    performance.now = () => window.previewTime;
    AudioContext.prototype.resume = () => Promise.reject(new Error('silent preview'));
  }
`;

const player = `
  import { NOTES } from '/src/song.ts';
  const hits = new URLSearchParams(location.search).get('hits');
  // Which of the 32 big notes are missed.
  const missed = hits === 'all' ? [] : [2, 5, 6, 11, 16, 19, 20, 25, 28];
  if (hits) {
    const observer = new MutationObserver(() => {
      if (document.body.dataset.state !== 'playing') return;
      observer.disconnect();
      setTimeout(() => {
        NOTES.filter((note) => note.size === 'big').forEach((note, n) => {
          if (missed.includes(n)) return;
          window.previewTime = 1000 + 5400 + note.timeMs;
          document.body.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'sdfjkl'[note.string - 1], bubbles: true }),
          );
        });
      }, 100);
    });
    observer.observe(document.body, { attributes: true });
  }
`;

export default defineConfig({
  plugins: [
    {
      name: 'preview-painting',
      transformIndexHtml: () => [
        { tag: 'script', children: holdClock, injectTo: 'head-prepend' },
        { tag: 'script', attrs: { type: 'module' }, children: player, injectTo: 'body' },
      ],
    },
  ],
});
