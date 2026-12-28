// For screenshots only: the app's dev server, where /?hits=N (0 to 32) plays N of the big notes by
// itself once Play is pressed and then jumps to the end of the song, to show the result. The run is
// silent and its clock is set by hand.
// Run: npx vite --config scripts/preview/result.config.mjs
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
  // Which of the 32 big notes are missed, in the order they are dropped.
  const order = [5, 19, 11, 28, 2, 25, 16, 6, 20, 9, 30, 13, 0, 22, 15, 3, 27, 8, 18, 31, 12, 24,
    1, 21, 10, 29, 4, 17, 26, 7, 23, 14];
  const missed = order.slice(0, 32 - Number(hits));
  if (hits !== null) {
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
        window.previewTime = 1000 + 60000;
      }, 100);
    });
    observer.observe(document.body, { attributes: true });
  }
`;

export default defineConfig({
  plugins: [
    {
      name: 'preview-result',
      transformIndexHtml: () => [
        { tag: 'script', children: holdClock, injectTo: 'head-prepend' },
        { tag: 'script', attrs: { type: 'module' }, children: player, injectTo: 'body' },
      ],
    },
  ],
});
