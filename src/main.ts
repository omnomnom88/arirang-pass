import { setUpInstrument } from './instrument';
import { drawEmptyPass } from './painting';

// The Play button is a placeholder: song play comes in a later milestone.
const canvas = document.querySelector<HTMLCanvasElement>('#painting');
if (canvas) {
  const border = getComputedStyle(document.documentElement).getPropertyValue('--border').trim();
  drawEmptyPass(canvas, border || '#a9b3ab');
}

const strings = document.querySelector<HTMLElement>('#strings');
if (strings) setUpInstrument(strings);
