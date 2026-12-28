import { drawEmptyPass } from './painting';
import { setUpStrings } from './strings';

// The Play button is a placeholder: song play comes in a later milestone.
const canvas = document.querySelector<HTMLCanvasElement>('#painting');
if (canvas) {
  const border = getComputedStyle(document.documentElement).getPropertyValue('--border').trim();
  drawEmptyPass(canvas, border || '#a9b3ab');
}

// The strings are silent for now: a later item connects their plucks to the audio.
const strings = document.querySelector<HTMLElement>('#strings');
if (strings) setUpStrings(strings);
