// For screenshots only: the app's dev server, where /?image=broken answers the painting with bytes
// that are not an image.
// Run: npx vite --config scripts/preview/images.config.mjs
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    {
      name: 'preview-images',
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          // The module that gives the file's URL ends in ?import&url, and must still be served.
          const image = request.url?.endsWith('/mountain-pass.png');
          if (!image || !request.headers.referer?.includes('image=broken')) return next();
          // Not a PNG, so the image fails to load as a damaged file would.
          response.setHeader('Content-Type', 'image/png');
          response.setHeader('Cache-Control', 'no-store');
          response.end('not an image');
        });
      },
    },
  ],
});
