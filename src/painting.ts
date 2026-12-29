import { NOTES, type Note } from './song';

/** Indices in `notes` of the big notes, in song order: the nth one paints stroke n. */
const bigNotes = (notes: readonly Note[]) =>
  notes.flatMap((note, index) => (note.size === 'big' ? [index] : []));

/** Which strokes are painted, given the indices in `notes` of the notes hit: one slot per big note. */
export function strokeSlots(hit: ReadonlySet<number>, notes: readonly Note[] = NOTES): boolean[] {
  return bigNotes(notes).map((index) => hit.has(index));
}

/** The NOTES indices of the hits that paint the first `count` strokes, and no others. */
export function firstStrokes(count: number): Set<number> {
  return new Set(bigNotes(NOTES).slice(0, count));
}

/** A rectangle of the painting's image, in pixels. */
export interface Cell {
  x: number;
  y: number;
  w: number;
  h: number;
}

const COLUMNS = 8;
const ROWS = 4;

/**
 * Splits an image into the 8x4 grid, row by row: cell n belongs to stroke slot n.
 * Leftover pixels go to the last column and the last row.
 */
export function gridCells(width: number, height: number): Cell[] {
  if (width <= 0 || height <= 0) throw new Error(`Invalid image size: ${width}x${height}`);

  const w = Math.floor(width / COLUMNS);
  const h = Math.floor(height / ROWS);
  return Array.from({ length: COLUMNS * ROWS }, (_, n) => {
    const column = n % COLUMNS;
    const row = Math.floor(n / COLUMNS);
    return {
      x: column * w,
      y: row * h,
      w: column === COLUMNS - 1 ? width - column * w : w,
      h: row === ROWS - 1 ? height - row * h : h,
    };
  });
}

export interface Point {
  x: number;
  y: number;
}

/** Which sides of a cell meet another painted cell: the brush does not break those. */
export interface Joined {
  top?: boolean;
  right?: boolean;
  bottom?: boolean;
  left?: boolean;
}

/** The brush edge lies this far inside its cell, at least and at most. */
const MIN_INSET = 0;
const MAX_INSET = 8;
/** How far a brushed corner is rounded off, and the distance between the points of an edge. */
const CORNER = 8;
const STEP = 5;

/** Repeatable numbers from 0 to 1 (mulberry32). */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The four sides of cell n's mask, clockwise from the top, each as its points. */
function brushSides(cell: Cell, n: number, joined: Joined): { open: boolean; points: Point[] }[] {
  const random = seeded(n + 1);
  const { x, y, w, h } = cell;
  const open = [!joined.top, !joined.right, !joined.bottom, !joined.left];
  // Each side runs from one corner along `along`, with `inward` pointing into the cell.
  const sides = [
    { from: { x, y }, along: { x: 1, y: 0 }, inward: { x: 0, y: 1 }, length: w },
    { from: { x: x + w, y }, along: { x: 0, y: 1 }, inward: { x: -1, y: 0 }, length: h },
    { from: { x: x + w, y: y + h }, along: { x: -1, y: 0 }, inward: { x: 0, y: -1 }, length: w },
    { from: { x, y: y + h }, along: { x: 0, y: -1 }, inward: { x: 1, y: 0 }, length: h },
  ];
  return sides.map(({ from, along, inward, length }, side) => {
    const at = (distance: number, inset: number): Point => ({
      x: from.x + along.x * distance + inward.x * inset,
      y: from.y + along.y * distance + inward.y * inset,
    });
    if (!open[side]) return { open: false, points: [at(0, 0), at(length, 0)] };

    const start = open[(side + 3) % 4] ? CORNER : 0;
    const end = length - (open[(side + 1) % 4] ? CORNER : 0);
    const count = Math.max(1, Math.ceil((end - start) / STEP));
    // A wave that swings in and out, as of a loaded brush, with the fine tremble of its hairs.
    const wave = Array.from(
      { length: Math.ceil(count / 2) + 2 },
      (_, k) => (k % 2) * 0.6 + random() * 0.4,
    );
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const k = Math.floor(i / 2);
      const slow = wave[k]! + (wave[k + 1]! - wave[k]!) * (i / 2 - k);
      const inset = MIN_INSET + (MAX_INSET - MIN_INSET) * (0.75 * slow + 0.25 * random());
      return at(start + ((end - start) * i) / count, inset);
    });
    return { open: true, points };
  });
}

/**
 * The closed brush-edged outline that masks cell n, inside the cell. It depends only on its
 * arguments, so a cell keeps its shape from one redraw to the next.
 */
export function brushPath(cell: Cell, n: number, joined: Joined = {}): Point[] {
  return brushSides(cell, n, joined).flatMap((side) => side.points);
}

/** Logical size of the painting, in the image's 3:2; the canvas is scaled to fit its panel. */
const WIDTH = 600;
const HEIGHT = 400;

/** Sizes the canvas, which clears it, and returns its context in logical pixels. */
function clearCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const scale = 2; // sharp on high-density screens
  canvas.width = WIDTH * scale;
  canvas.height = HEIGHT * scale;
  ctx.scale(scale, scale);
  return ctx;
}

export interface PaintingColors {
  /** The dashed outline shown before the first stroke. */
  outline: string;
  /** The sheet of paper, seen in the gaps. */
  paper: string;
  /** The paper under a stroke, a shade lighter, so that a stroke of open sky shows too. */
  stroke: string;
}

/**
 * Redraws the painting for the notes hit: the image's cell of each painted stroke, behind its
 * brush-edged mask. Without an image, or before the first stroke, it shows the empty pass.
 */
export function drawPainting(
  canvas: HTMLCanvasElement,
  image: (CanvasImageSource & { width: number; height: number }) | null,
  hit: ReadonlySet<number>,
  colors: PaintingColors,
  notes: readonly Note[] = NOTES,
): void {
  const slots = strokeSlots(hit, notes);
  const painted = image ? slots.filter(Boolean).length : 0;
  canvas.setAttribute(
    'aria-label',
    painted
      ? `Ink painting of a mountain pass, ${painted} of ${slots.length} parts painted`
      : 'An empty mountain pass, not yet painted',
  );
  if (!image || !painted) return drawEmptyPass(canvas, colors.outline);

  const ctx = clearCanvas(canvas);
  if (!ctx) return;
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const sources = gridCells(image.width, image.height);
  gridCells(WIDTH, HEIGHT).forEach((cell, n) => {
    if (!slots[n]) return;
    const column = n % COLUMNS;
    const sides = brushSides(cell, n, {
      top: slots[n - COLUMNS],
      right: column < COLUMNS - 1 && slots[n + 1],
      bottom: slots[n + COLUMNS],
      left: column > 0 && slots[n - 1],
    });

    ctx.save();
    ctx.beginPath();
    sides
      .flatMap((side) => side.points)
      .forEach((point, i) => (i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = colors.stroke;
    ctx.fill();
    // The image is ink on white: multiplied, the white takes the colour of the paper.
    ctx.globalCompositeOperation = 'multiply';
    const from = sources[n]!;
    ctx.drawImage(image, from.x, from.y, from.w, from.h, cell.x, cell.y, cell.w, cell.h);

    // The ink thins out towards a brushed edge.
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = colors.paper;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    sides.forEach((side, i) => {
      if (!side.open) return;
      side.points.forEach((point, j) =>
        j ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y),
      );
      const next = sides[(i + 1) % 4]!;
      if (next.open) ctx.lineTo(next.points[0]!.x, next.points[0]!.y);
    });
    for (const [width, alpha] of [
      [9, 0.25],
      [5, 0.3],
      [2, 0.4],
    ] as const) {
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.stroke();
    }
    ctx.restore();
  });
}

/** Draws the unpainted mountain pass: a dashed outline where strokes will go. */
export function drawEmptyPass(canvas: HTMLCanvasElement, color: string): void {
  const ctx = clearCanvas(canvas);
  if (!ctx) return;
  // The outline is 280 high: it sits in the middle of the sheet.
  ctx.translate(0, (HEIGHT - 280) / 2);

  ctx.strokeStyle = color;
  ctx.lineWidth = 3; // still visible when scaled down on a phone
  ctx.lineJoin = 'round';
  ctx.setLineDash([6, 8]);

  // Mountain ridges
  ctx.beginPath();
  ctx.moveTo(30, 240);
  ctx.lineTo(180, 100);
  ctx.lineTo(265, 180);
  ctx.lineTo(385, 60);
  ctx.lineTo(570, 240);
  ctx.stroke();

  // The path through the pass
  ctx.beginPath();
  ctx.moveTo(230, 272);
  ctx.bezierCurveTo(330, 245, 215, 215, 265, 182);
  ctx.stroke();

  // Where the sun rises
  ctx.beginPath();
  ctx.arc(495, 62, 26, 0, Math.PI * 2);
  ctx.stroke();
}
