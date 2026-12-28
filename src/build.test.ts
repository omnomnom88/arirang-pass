import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { describe, expect, it, onTestFinished } from 'vitest';
import { SOUND_FILES } from './fake-sounds';

const MEDIA = /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|mp3|wav|ogg|m4a|aac|flac|webm)$/i;

describe('production build', () => {
  it('writes index.html and the ten .ogg files, with no other image or audio file', async () => {
    const outDir = mkdtempSync(join(tmpdir(), 'arirang-build-'));
    onTestFinished(() => rmSync(outDir, { recursive: true, force: true }));

    await build({ logLevel: 'silent', build: { outDir, emptyOutDir: true } });

    expect(existsSync(join(outDir, 'index.html'))).toBe(true);
    const files = readdirSync(outDir, { recursive: true, encoding: 'utf8' });
    // Vite adds a hash to each name: assets/kung-1a2b3c4d.ogg.
    const media = files
      .filter((file) => MEDIA.test(file))
      .map((file) => file.replace(/^assets[\\/]/, '').replace(/-[\w-]{8}(?=\.ogg$)/, ''));
    expect(media.sort()).toEqual(SOUND_FILES.map((file) => file.replace('assets/audio/', '')).sort());
  }, 30_000);
});
