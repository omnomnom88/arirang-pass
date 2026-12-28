import { createAudio, type Audio } from './audio';
import { setUpInstrument } from './instrument';
import { drawEmptyPass } from './painting';
import { setUpPlay } from './play';

const canvas = document.querySelector<HTMLCanvasElement>('#painting');
if (canvas) {
  const border = getComputedStyle(document.documentElement).getPropertyValue('--border').trim();
  drawEmptyPass(canvas, border || '#a9b3ab');
}

// One sound output for the strings and Play, created on the first user gesture.
let audio: Audio | undefined;
const getAudio = () => (audio ??= createAudio());

const button = document.querySelector<HTMLButtonElement>('.play');
const play = button ? setUpPlay(button, getAudio) : undefined;

// While the song runs, Play judges the plucks.
const strings = document.querySelector<HTMLElement>('#strings');
if (strings) setUpInstrument(strings, getAudio, (index) => play?.pluck(index) ?? false);
