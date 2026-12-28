// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('loadMountainPass', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  /** Replaces Image with one whose load is ended by hand. jsdom itself never fetches images. */
  async function setUp() {
    const images: FakeImage[] = [];
    class FakeImage {
      src = '';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor() {
        images.push(this);
      }
    }
    vi.stubGlobal('Image', FakeImage);
    const { loadMountainPass } = await import('./images');
    return { images, loadMountainPass };
  }

  it('resolves to the loaded mountain-pass.png, loading it only once', async () => {
    const { images, loadMountainPass } = await setUp();
    const first = loadMountainPass();
    const second = loadMountainPass();
    expect(images).toHaveLength(1);
    expect(images[0]!.src).toContain('assets/images/mountain-pass.png');
    images[0]!.onload!();

    expect(await first).toBe(images[0]);
    expect(await second).toBe(images[0]);
  });

  it('resolves to null when the file fails, and does not retry', async () => {
    const { images, loadMountainPass } = await setUp();
    const first = loadMountainPass();
    images[0]!.onerror!();

    expect(await first).toBeNull();
    expect(await loadMountainPass()).toBeNull();
    expect(images).toHaveLength(1);
  });
});
