// For screenshots only: the app's dev server, where the address says how the sound files arrive.
// /?sounds=slow never answers them, /?sounds=missing answers one with 404.
// /preview-sounds.html is not part of the app: it shows the six string files themselves, in players.
// Run: npx vite --config scripts/preview/sounds.config.mjs
import { defineConfig } from 'vite';

const players = ['d4', 'e4', 'g4', 'a4', 'b4', 'd5']
  .map((name) => `assets/audio/string-${name}.ogg`)
  .map((file) => `<p>${file}<br><audio controls preload="auto" src="/${file}"></audio></p>`)
  .join('');
const listing = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Preview: string sound files</title>
<link rel="icon" href="data:,"><link rel="stylesheet" href="/src/styles.css">
<header><h1>String sound files</h1><p class="sub">Preview only, not a screen of the game.</p></header>
<main style="flex-direction: row; flex-wrap: wrap; justify-content: center; flex: none">${players}</main></html>`;

const sounds = `
  const mode = new URLSearchParams(location.search).get('sounds');
  const real = window.fetch.bind(window);
  if (mode === 'slow') window.fetch = () => new Promise(() => {});
  if (mode === 'missing') {
    window.fetch = (url, init) =>
      String(url).includes('jing') ? Promise.resolve(new Response(null, { status: 404 })) : real(url, init);
  }
`;

export default defineConfig({
  plugins: [
    {
      name: 'preview-sounds',
      transformIndexHtml: () => [{ tag: 'script', children: sounds, injectTo: 'head-prepend' }],
      configureServer(server) {
        server.middlewares.use('/preview-sounds.html', (_request, response) => {
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.end(listing);
        });
      },
    },
  ],
});
