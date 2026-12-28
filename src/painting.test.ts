// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import type { Audio } from './audio';
import { brushPath, drawPainting, gridCells, strokeSlots, type Cell } from './painting';
import { setUpPlay } from './play';
import { NOTES } from './song';

const big = NOTES.flatMap((note, index) => (note.size === 'big' ? [index] : []));
const small = NOTES.flatMap((note, index) => (note.size === 'small' ? [index] : []));
const painted = (slots: boolean[]) => slots.flatMap((on, index) => (on ? [index] : []));

const colors = { outline: '#a9b3ab', paper: '#dde3dc', stroke: '#eaeee8' };
const picture = { width: 1536, height: 1024 } as HTMLImageElement;

/** A canvas whose 2D context only records what it is asked to draw. */
function fakeCanvas() {
  const context = {
    drawImage: vi.fn(),
    clip: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    save: () => {},
    restore: () => {},
    scale: () => {},
    translate: () => {},
    fillRect: () => {},
    fill: () => {},
    stroke: () => {},
    beginPath: () => {},
    closePath: () => {},
    arc: () => {},
    bezierCurveTo: () => {},
    setLineDash: () => {},
  };
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue(context as never);
  return { canvas, context };
}

/** The source rectangles drawn from the image. */
const drawnFrom = (drawImage: ReturnType<typeof vi.fn>) =>
  drawImage.mock.calls.map((call) => call.slice(1, 5));

describe('brushPath', () => {
  const cells = gridCells(600, 400);
  const outside = ({ x, y }: { x: number; y: number }, cell: Cell) =>
    Math.hypot(Math.max(cell.x - x, 0, x - cell.x - cell.w), Math.max(cell.y - y, 0, y - cell.y - cell.h));
  const fromEdge = ({ x, y }: { x: number; y: number }, cell: Cell) =>
    Math.min(Math.abs(x - cell.x), Math.abs(x - cell.x - cell.w), Math.abs(y - cell.y), Math.abs(y - cell.y - cell.h));

  it('is the same each time, and stays within 8 px of its cell rectangle', () => {
    cells.forEach((cell, n) => {
      const path = brushPath(cell, n);
      expect(brushPath(cell, n)).toEqual(path);
      expect(path.length).toBeGreaterThan(20);
      for (const point of path) {
        expect(outside(point, cell)).toBeLessThanOrEqual(8);
        expect(fromEdge(point, cell)).toBeLessThanOrEqual(8);
      }
    });
  });

  it('is irregular, and differs from cell to cell', () => {
    const insets = (n: number) => brushPath(cells[n]!, n).map((point) => fromEdge(point, cells[n]!).toFixed(2));
    expect(new Set(insets(0)).size).toBeGreaterThan(10);
    expect(insets(0)).not.toEqual(insets(1));
  });

  it('leaves a joined side straight on its cell edge', () => {
    const cell = cells[9]!;
    const path = brushPath(cell, 9, { right: true });
    const right = cell.x + cell.w;
    const corner = path.findIndex((point) => point.x === right && point.y === cell.y);
    expect(path[corner + 1]).toEqual({ x: right, y: cell.y + cell.h });
  });
});

describe('drawPainting', () => {
  afterEach(() => vi.restoreAllMocks());

  it('draws cell 0 once from its source rectangle for the 1st big note', () => {
    const { canvas, context } = fakeCanvas();
    drawPainting(canvas, picture, new Set([big[0]!]), colors);
    expect(context.drawImage.mock.calls).toEqual([[picture, 0, 0, 192, 256, 0, 0, 75, 100]]);
    expect(context.clip).toHaveBeenCalledOnce();
    expect(canvas.getAttribute('aria-label')).toContain('1 of 32');
  });

  it('draws cells 0 and 2 for big notes 1 and 3, leaving cell 1 unpainted', () => {
    const { canvas, context } = fakeCanvas();
    drawPainting(canvas, picture, new Set([big[0]!, big[2]!]), colors);
    expect(drawnFrom(context.drawImage)).toEqual([
      [0, 0, 192, 256],
      [384, 0, 192, 256],
    ]);
  });

  it('draws all 32 cells when every big note is hit', () => {
    const { canvas, context } = fakeCanvas();
    drawPainting(canvas, picture, new Set(big), colors);
    expect(drawnFrom(context.drawImage)).toEqual(gridCells(1536, 1024).map((c) => [c.x, c.y, c.w, c.h]));
  });

  it.each([
    ['no hits', picture, []],
    ['only small notes hit', picture, [small[0]!]],
    ['no image', null, [big[0]!]],
  ])('shows the empty pass with %s', (_, image, hits) => {
    const { canvas, context } = fakeCanvas();
    drawPainting(canvas, image, new Set(hits), colors);
    expect(context.drawImage).not.toHaveBeenCalled();
    expect(context.lineTo).toHaveBeenCalled(); // the outline
    expect(canvas.getAttribute('aria-label')).toBe('An empty mountain pass, not yet painted');
  });
});

describe('redraw on hit', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    for (const key of ['state', 'audio', 'hits', 'strokes']) delete document.body.dataset[key];
  });

  /** The page's Play, painting a fake canvas, with a clock set by hand and no frames. */
  async function startSong(image: HTMLImageElement | null) {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
    const { canvas, context } = fakeCanvas();
    let time = 0;
    const audio: Audio = {
      available: true,
      loadAssets: async () => true,
      unlock: () => {},
      start: async () => false,
      pluck: () => {},
      scheduleDrums: () => {},
      cancelDrums: () => {},
      clockMs: () => null,
      latencyMs: () => 0,
    };
    const paint = vi.fn((hit: ReadonlySet<number>) => drawPainting(canvas, image, hit, colors));
    const button = document.querySelector<HTMLButtonElement>('.play')!;
    button.disabled = false;
    const play = setUpPlay(button, () => audio, { now: () => time, request: () => 0, cancel: () => {} }, paint);
    onTestFinished(play.dispose);
    button.click();
    await new Promise((done) => setTimeout(done));
    return {
      context,
      paint,
      /** Plucks NOTES[index] when it is due. */
      hit(index: number) {
        const note = NOTES[index]!;
        time = 5400 + note.timeMs;
        play.pluck((note.string - 1) as 0);
      },
    };
  }

  it('redraws the painting and adds one stroke at the slot of the note hit', async () => {
    const song = await startSong(picture);
    expect(document.body.dataset.strokes).toBe('0'.repeat(32));
    expect(song.context.drawImage).not.toHaveBeenCalled();
    song.paint.mockClear();

    song.hit(big[2]!);

    expect(song.paint).toHaveBeenCalledOnce();
    expect(document.body.dataset.strokes).toBe(`001${'0'.repeat(29)}`);
    expect(drawnFrom(song.context.drawImage)).toEqual([[384, 0, 192, 256]]);
  });

  it('counts the hit and draws no file when the image failed to load', async () => {
    const song = await startSong(null);
    expect(document.body.dataset.hits).toBe('0');

    expect(() => song.hit(big[0]!)).not.toThrow();

    expect(document.body.dataset.hits).toBe('1');
    expect(song.context.drawImage).not.toHaveBeenCalled();
  });
});

describe('gridCells', () => {
  it('splits a 1600x800 image into 32 cells of 200x200', () => {
    const cells = gridCells(1600, 800);
    expect(cells).toHaveLength(32);
    expect(cells[0]).toEqual({ x: 0, y: 0, w: 200, h: 200 });
    expect(cells[31]).toEqual({ x: 1400, y: 600, w: 200, h: 200 });
  });

  it('orders the cells row by row, 8 to a row', () => {
    gridCells(1600, 800).forEach((cell, n) => {
      expect(cell).toEqual({ x: (n % 8) * 200, y: Math.floor(n / 8) * 200, w: 200, h: 200 });
    });
  });

  it('covers every pixel exactly once when the size does not divide evenly', () => {
    const covered = new Uint8Array(1601 * 803);
    for (const { x, y, w, h } of gridCells(1601, 803)) {
      expect(x + w).toBeLessThanOrEqual(1601);
      expect(y + h).toBeLessThanOrEqual(803);
      for (let row = y; row < y + h; row++) {
        for (let column = x; column < x + w; column++) covered[row * 1601 + column]!++;
      }
    }
    expect(covered.every((times) => times === 1)).toBe(true);
  });

  it('gives the leftover pixels to the last column and row', () => {
    const cells = gridCells(1601, 803);
    expect(cells[0]).toEqual({ x: 0, y: 0, w: 200, h: 200 });
    expect(cells[31]).toEqual({ x: 1400, y: 600, w: 201, h: 203 });
  });

  it.each([
    [0, 800],
    [1600, 0],
    [0, 0],
  ])('throws for a %ix%i image', (width, height) => {
    expect(() => gridCells(width, height)).toThrow('size');
  });
});

describe('strokeSlots', () => {
  it('has 32 unpainted slots for no hits, and leaves the set alone', () => {
    const hit = new Set<number>();
    expect(strokeSlots(hit)).toEqual(Array(32).fill(false));
    expect(hit.size).toBe(0);
  });

  it('paints each hit big note at its own place, leaving gaps', () => {
    const hit = new Set([big[31]!, big[0]!, big[2]!]);
    const slots = strokeSlots(hit);
    expect(slots).toHaveLength(32);
    expect(painted(slots)).toEqual([0, 2, 31]);
    expect([...hit]).toEqual([big[31], big[0], big[2]]);
  });

  it('paints all 32 strokes when every big note is hit', () => {
    expect(strokeSlots(new Set(big))).toEqual(Array(32).fill(true));
  });

  it.each([[[]], [[big[1]!, big[30]!]], [big]])('ignores small notes (big notes hit: %#)', (hits) => {
    expect(small.length).toBeGreaterThan(0);
    expect(strokeSlots(new Set([...hits, ...small]))).toEqual(strokeSlots(new Set(hits)));
  });
});
