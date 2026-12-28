/** Keeps Play blocked until every sound and image file has loaded, and says how loading went. */
import type { Audio } from './audio';

export const READY_MESSAGE = 'Sound will turn on when you press Play';
export const FAILED_MESSAGE = 'Some files failed to load. Reload the page to try again.';

/**
 * Loads the sounds, and the painting when `loadPainting` is given, with `button` disabled. It is
 * enabled when all of them have loaded; after a failure it stays disabled, and there is no retry.
 * `loadPainting` resolves to null when its image cannot be loaded.
 */
export async function setUpLoading(
  button: HTMLButtonElement,
  audio: Audio,
  loadPainting?: () => Promise<HTMLImageElement | null>,
): Promise<void> {
  button.disabled = true;
  const [sounds, painting] = await Promise.all([audio.loadAssets(), loadPainting?.()]);
  const loaded = sounds && painting !== null;
  button.disabled = !loaded;
  const message = document.querySelector('.msg');
  if (!message) return;
  message.textContent = loaded ? READY_MESSAGE : FAILED_MESSAGE;
  message.classList.toggle('err', !loaded);
}
