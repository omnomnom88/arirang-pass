import { NOTES } from './song';

/** Indices in NOTES of the big notes, in song order: the nth one paints stroke n. */
const BIG_NOTES = NOTES.flatMap((note, index) => (note.size === 'big' ? [index] : []));

/** Which strokes are painted, given the NOTES indices of the notes hit: one slot per big note. */
export function strokeSlots(hit: ReadonlySet<number>): boolean[] {
  return BIG_NOTES.map((index) => hit.has(index));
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

/** Logical size of the painting; the canvas is scaled to fit its panel. */
const WIDTH = 600;
const HEIGHT = 280;

/** Draws the unpainted mountain pass: a dashed outline where strokes will go. */
export function drawEmptyPass(canvas: HTMLCanvasElement, color: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const scale = 2; // sharp on high-density screens
  canvas.width = WIDTH * scale;
  canvas.height = HEIGHT * scale;
  ctx.scale(scale, scale);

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
