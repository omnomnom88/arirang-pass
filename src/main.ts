import { createAudio } from './audio';
import { loadMountainPass } from './images';
import { setUpInstrument } from './instrument';
import { setUpLoading } from './loading';
import { drawEmptyPass } from './painting';
import { setUpPlay } from './play';

const canvas = document.querySelector<HTMLCanvasElement>('#painting');
if (canvas) {
  const border = getComputedStyle(document.documentElement).getPropertyValue('--border').trim();
  drawEmptyPass(canvas, border || '#a9b3ab');
}

// One sound output for loading, the strings and Play. It stays suspended until a user gesture.
const audio = createAudio();
const getAudio = () => audio;

const button = document.querySelector<HTMLButtonElement>('.play');
const play = button ? setUpPlay(button, getAudio) : undefined;
if (button) void setUpLoading(button, audio, loadMountainPass);

// While the song runs, Play judges the plucks.
const strings = document.querySelector<HTMLElement>('#strings');
const removeInstrument = strings
  ? setUpInstrument(strings, getAudio, (index) => play?.pluck(index) ?? false)
  : undefined;

/** Removes the page's listeners and pending timers. Tests call it; the page itself never does. */
export function teardown(): void {
  removeInstrument?.();
  play?.dispose();
}
