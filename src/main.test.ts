// @vitest-environment jsdom
/** The page as main.ts wires it: a hit in the song paints the loaded image. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { decodeFake, stubFetch } from './fake-sounds';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const settle = () => new Promise((done) => setTimeout(done));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

it('draws the loaded mountain pass on the painting when a big note is hit', async () => {
  const images: unknown[] = [];
  vi.stubGlobal(
    'Image',
    class {
      width = 1536;
      height = 1024;
      onload: (() => void) | null = null;
      constructor() {
        images.push(this);
      }
      set src(_: string) {
        queueMicrotask(() => this.onload!());
      }
    },
  );
  stubFetch();
  const node = () => ({
    gain: { value: 1, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
    frequency: { value: 0 },
    playbackRate: { value: 1 },
    connect: () => {},
    disconnect: () => {},
    start: () => {},
    stop: () => {},
  });
  const context = {
    state: 'suspended',
    currentTime: 0,
    resume: async () => void (context.state = 'running'),
    decodeAudioData: decodeFake,
    createBufferSource: node,
    createGain: node,
    createOscillator: node,
  };
  vi.stubGlobal(
    'AudioContext',
    class {
      constructor() {
        return context;
      }
    },
  );
  vi.stubGlobal('requestAnimationFrame', () => 0);

  const drawImage = vi.fn();
  const painting = new Proxy({ drawImage } as Record<string | symbol, unknown>, {
    get: (target, name) => target[name] ?? (() => {}),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return (this.id === 'painting' ? painting : null) as never;
  });
  document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;

  const { teardown } = await import('./main');
  onTestFinished(teardown);
  await settle();
  document.querySelector<HTMLButtonElement>('.play')!.click();
  await settle();
  expect(drawImage).not.toHaveBeenCalled();

  // The first big note, on string 1, is due when the lead-in ends.
  context.currentTime = 5.4;
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }));

  expect(document.body.dataset.hits).toBe('1');
  expect(drawImage.mock.calls).toEqual([[images[0], 0, 0, 192, 256, 0, 0, 75, 100]]);
});
