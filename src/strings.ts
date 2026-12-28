/** The six strings on the screen: builds their buttons and swings them when plucked. */
import type { StringIndex } from './audio';
import { STRING_PITCHES } from './song';

/** How long a plucked string stays dark and swinging. */
export const PLUCK_MS = 450;

const PITCHES = Object.values(STRING_PITCHES);

/** The string a keyboard key plucks, in either letter case; null for every other key. */
export function stringForKey(key: string): StringIndex | null {
  const index = PITCHES.findIndex((pitch) => pitch.key === key.toUpperCase());
  return index < 0 ? null : (index as StringIndex);
}

/**
 * Fills `box` with one button per string, lowest on the left. A string is plucked by its key,
 * by pointer, or by Enter/Space while it has focus; `onPluck` hears of every pluck.
 * Returns a function that removes the keyboard listener and pending timers.
 */
export function setUpStrings(box: HTMLElement, onPluck: (index: StringIndex) => void = () => {}): () => void {
  const timers: (ReturnType<typeof setTimeout> | undefined)[] = [];

  const buttons = PITCHES.map(({ name, key }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 's';
    button.setAttribute('aria-label', `String ${i + 1}, ${name}, key ${key}`);
    for (const [className, text] of [['line', ''], ['bridge', ''], ['key', key], ['note', name]] as const) {
      const part = document.createElement('span');
      part.className = className;
      part.textContent = text;
      button.append(part);
    }

    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return; // right and middle clicks do not pluck
      event.preventDefault();
      pluck(i as StringIndex);
    });
    // Enter and Space arrive as a click without a pointer press (detail 0).
    button.addEventListener('click', (event) => {
      if (event.detail === 0) pluck(i as StringIndex);
    });
    // A held Enter would otherwise click again and again.
    button.addEventListener('keydown', (event) => {
      if (event.repeat) event.preventDefault();
    });
    return button;
  });

  function pluck(index: StringIndex): void {
    const button = buttons[index]!;
    button.classList.remove('on', 'swing');
    void button.offsetWidth; // restarts the swing when plucked again
    button.classList.add('on', 'swing');
    clearTimeout(timers[index]);
    timers[index] = setTimeout(() => button.classList.remove('on', 'swing'), PLUCK_MS);
    onPluck(index);
  }

  function onKeyDown(event: KeyboardEvent): void {
    // Held keys and browser shortcuts such as Ctrl+S or Cmd+L are not plucks.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const index = stringForKey(event.key);
    if (index !== null) pluck(index);
  }

  box.replaceChildren(...buttons);
  document.addEventListener('keydown', onKeyDown);

  return () => {
    document.removeEventListener('keydown', onKeyDown);
    timers.forEach((timer) => clearTimeout(timer));
  };
}
