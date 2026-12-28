/** Keeps Play blocked until every sound file has loaded, and says how loading went. */
import type { Audio } from './audio';

export const READY_MESSAGE = 'Sound will turn on when you press Play';
export const FAILED_MESSAGE = 'Some sounds failed to load. Reload the page to try again.';

/**
 * Loads the sounds with `button` disabled. It is enabled when all of them have loaded; after a
 * failure it stays disabled, and there is no retry.
 */
export async function setUpLoading(button: HTMLButtonElement, audio: Audio): Promise<void> {
  button.disabled = true;
  const loaded = await audio.loadAssets();
  button.disabled = !loaded;
  const message = document.querySelector('.msg');
  if (!message) return;
  message.textContent = loaded ? READY_MESSAGE : FAILED_MESSAGE;
  message.classList.toggle('err', !loaded);
}
