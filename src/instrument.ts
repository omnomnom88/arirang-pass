/** The playable strings: every pluck on the screen also sounds. */
import { createAudio, type Audio } from './audio';
import { setUpStrings } from './strings';

/**
 * Sets up the strings in `box` with their sound. The audio is asked of `getAudio` on the first
 * pluck, a user gesture, so the browser lets it start.
 * Returns a function that removes the listeners and pending timers.
 */
export function setUpInstrument(box: HTMLElement, getAudio: () => Audio = createAudio): () => void {
  let audio: Audio | undefined;
  const removeStrings = setUpStrings(box, (index) => {
    audio ??= getAudio();
    audio.pluck(index);
  });

  // Browsers let a touch start sound only when the finger lifts, not when it lands.
  function onPointerUp(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') audio?.unlock();
  }
  document.addEventListener('pointerup', onPointerUp);

  return () => {
    document.removeEventListener('pointerup', onPointerUp);
    removeStrings();
  };
}
