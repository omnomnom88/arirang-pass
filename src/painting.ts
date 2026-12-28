import { NOTES } from './song';

/** Indices in NOTES of the big notes, in song order: the nth one paints stroke n. */
const BIG_NOTES = NOTES.flatMap((note, index) => (note.size === 'big' ? [index] : []));

/** Which strokes are painted, given the NOTES indices of the notes hit: one slot per big note. */
export function strokeSlots(hit: ReadonlySet<number>): boolean[] {
  return BIG_NOTES.map((index) => hit.has(index));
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
