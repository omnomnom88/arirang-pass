import { createAudio } from './audio';
import { loadMountainPass } from './images';
import { setUpInstrument } from './instrument';
import { parseLink } from './link';
import { setUpLoading } from './loading';
import { drawPainting, firstStrokes } from './painting';
import { setUpPlay } from './play';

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
const paint = (hit: ReadonlySet<number>) => {
  if (canvas) drawPainting(canvas, mountainPass, hit, colors);
};
paint(new Set());
const resultCanvas = document.querySelector<HTMLCanvasElement>('#result-painting');
const paintResult = (hit: ReadonlySet<number>) => {
  if (resultCanvas) drawPainting(resultCanvas, mountainPass, hit, colors);
};
void loadMountainPass().then((image) => (mountainPass = image));

// One sound output for loading, the strings and Play. It stays suspended until a user gesture.
const audio = createAudio();
const getAudio = () => audio;

const button = document.querySelector<HTMLButtonElement>('.play');
const play = button ? setUpPlay(button, getAudio, undefined, paint, paintResult) : undefined;
const loading = button ? setUpLoading(button, audio, loadMountainPass) : undefined;

// A link to a result shows it once everything has loaded, so that the painting can be drawn and
// Play again works. After a failed load the start screen stays, and says so.
const link = parseLink(location.search);
if (link.screen === 'result') {
  void loading?.then(() => {
    if (!button?.disabled) play?.showResult(firstStrokes(link.hits));
  });
}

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
