# arirang-pass

A calm browser rhythm game: pluck a six-string gayageum to Arirang. See [docs/spec.md](docs/spec.md).

So far there is the project base and a title page; the strings, sound and song come in later milestones.

## Develop

Needs Node.js 22.22.2+, 24.15+ or 26+.

```sh
npm install
npm run dev      # local dev server
npm test         # Vitest, once
npm run build    # type-check, then build the static site into dist/
npm run preview  # serve the built site
```

`npm test` also opens the page in a headless browser to check the phone layout. On Linux x64 that browser comes with `npm install`; elsewhere it uses your installed Google Chrome, or the one `CHROME_PATH` names.
