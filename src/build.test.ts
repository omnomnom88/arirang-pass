import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'vite';
import { describe, expect, it, onTestFinished } from 'vitest';

const MEDIA = /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|mp3|wav|ogg|m4a|aac|flac|webm)$/i;

describe('production build', () => {
  it('writes index.html and no image or audio files', async () => {
    const outDir = mkdtempSync(join(tmpdir(), 'arirang-build-'));
    onTestFinished(() => rmSync(outDir, { recursive: true, force: true }));

    await build({ logLevel: 'silent', build: { outDir, emptyOutDir: true } });

    expect(existsSync(join(outDir, 'index.html'))).toBe(true);
    const files = readdirSync(outDir, { recursive: true, encoding: 'utf8' });
    expect(files.filter((file) => MEDIA.test(file))).toEqual([]);
  }, 30_000);
});
