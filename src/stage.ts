/** The canvas over the strings, where the notes glide down to the bridges. */
import { BIG_RADIUS, SMALL_RADIUS, type FallingNote } from './notes';

export interface Stage {
  draw(notes: readonly FallingNote[]): void;
  /** Takes the canvas off the strings. */
  remove(): void;
}

/**
 * Lays a canvas over the strings in `box`. It lets every click through. Each frame reads the
 * strings' places afresh, so notes stay on them when the window changes.
 */
export function createStage(box: HTMLElement): Stage {
  const canvas = document.createElement('canvas');
  canvas.className = 'notes';
  canvas.setAttribute('aria-hidden', 'true');
  box.append(canvas);

  const styles = getComputedStyle(document.documentElement);
  const color = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
  const ink = color('--fg', '#1b1d1f');
  const pale = color('--surface', '#eaeee8');
  const grey = color('--muted', '#4b5450');

  function draw(notes: readonly FallingNote[]): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bounds = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    const width = Math.round(bounds.width * scale);
    const height = Math.round(bounds.height * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, bounds.width, bounds.height);

    const strings = [...box.querySelectorAll('.s')].map((string) => {
      const around = string.getBoundingClientRect();
      const bridge = string.querySelector('.bridge')!.getBoundingClientRect();
      return {
        x: around.left + around.width / 2 - bounds.left,
        // A new note is whole, not cut off by the top edge.
        top: Math.max(around.top - bounds.top, BIG_RADIUS + 1),
        line: bridge.top - bounds.top,
      };
    });

    for (const { note, y } of notes) {
      const string = strings[note.string - 1];
      if (!string) continue;
      const big = note.size === 'big';
      ctx.beginPath();
      ctx.arc(string.x, string.top + y * (string.line - string.top), big ? BIG_RADIUS : SMALL_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = big ? ink : pale;
      ctx.fill();
      // A big note has a pale rim that parts it from the ink string; a small one a grey outline.
      ctx.lineWidth = 2;
      ctx.strokeStyle = big ? pale : grey;
      ctx.stroke();
    }
  }

  return { draw, remove: () => canvas.remove() };
}
