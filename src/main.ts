import { createAudio } from './audio';
import { loadMountainPass } from './images';
import { setUpInstrument } from './instrument';
import { parseLink } from './link';
import { setUpLoading } from './loading';
import { fallingNotes } from './notes';
import { drawPainting, firstStrokes } from './painting';
import { setUpPlay } from './play';
import type { Note } from './song';
import { createStage } from './stage';
import { setUpStrings } from './strings';

const canvas = document.querySelector<HTMLCanvasElement>('#painting');
const styles = getComputedStyle(document.documentElement);
const color = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
const colors = {
  outline: color('--border', '#a9b3ab'),
  paper: color('--bg', '#dde3dc'),
  stroke: color('--surface', '#eaeee8'),
};

// Null until the file has loaded, and for good if it fails. Play waits for it (see setUpLoading).
let mountainPass: HTMLImageElement | null = null;
const paint = (hit: ReadonlySet<number>, notes?: readonly Note[]) => {
  if (canvas) drawPainting(canvas, mountainPass, hit, colors, notes);
};
paint(new Set());
const resultCanvas = document.querySelector<HTMLCanvasElement>('#result-painting');
const paintResult = (hit: ReadonlySet<number>, notes?: readonly Note[]) => {
  if (resultCanvas) drawPainting(resultCanvas, mountainPass, hit, colors, notes);
};
void loadMountainPass().then((image) => (mountainPass = image));

// One sound output for loading, the strings and Play. It stays suspended until a user gesture.
const audio = createAudio();
const getAudio = () => audio;

const button = document.querySelector<HTMLButtonElement>('.play');
const play = button ? setUpPlay(button, getAudio, undefined, paint, paintResult) : undefined;
const loading = button ? setUpLoading(button, audio, loadMountainPass) : undefined;
const strings = document.querySelector<HTMLElement>('#strings');

/** Removes what a frozen game listens to. */
let unfreeze: (() => void) | undefined;

/** Shows the game standing still at `at` seconds of the song, with nothing hit. */
function freeze(at: number): void {
  if (!button || !strings) return;
  const stage = createStage(strings);
  const draw = () => stage.draw(fallingNotes(at * 1000, new Set(), 0));
  const say = (selector: string, text: string) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = text;
  };
  button.hidden = true;
  // A frozen game is always Arirang's: there is nothing to choose.
  const songs = document.querySelector<HTMLFieldSetElement>('.songs');
  if (songs) songs.disabled = true;
  say('.sub', `The game stands still at ${at} s.`);
  say('.msg', 'Nothing moves. Open the page without the link to play.');
  draw();
  // No frames are drawn, so the notes are moved back onto the strings when the window changes.
  window.addEventListener('resize', draw);
  unfreeze = () => window.removeEventListener('resize', draw);
  document.body.dataset.frozen = String(at);
}

// A link to a moment shows it once everything has loaded, so that the painting can be drawn and
// Play again works. After a failed load the start screen stays, and says so.
const link = parseLink(location.search);
const whenLoaded = (show: () => void) =>
  void loading?.then(() => {
    if (!button?.disabled) show();
  });
if (link.screen === 'result') whenLoaded(() => play?.showResult(firstStrokes(link.hits)));
if (link.freeze) whenLoaded(() => freeze(link.at));
if (link.auto) whenLoaded(() => play?.playItself());

let removeInstrument: (() => void) | undefined;
if (strings && link.freeze) {
  // The strings of a frozen game are only a picture: they neither swing nor sound.
  setUpStrings(strings)();
  strings.inert = true;
} else if (strings) {
  // While the song runs, Play judges the plucks.
  removeInstrument = setUpInstrument(strings, getAudio, (index) => play?.pluck(index) ?? false);
}

/** Removes the page's listeners and pending timers. Tests call it; the page itself never does. */
export function teardown(): void {
  unfreeze?.();
  removeInstrument?.();
  play?.dispose();
}
