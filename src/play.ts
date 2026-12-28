/** The Play button: turns sound on and moves the page from the start screen to playing. */
import type { Audio } from './audio';
import { START, startPlaying, type Game } from './game';

/** Shows the playing state in place of the Play button and its sound note. */
function showPlaying(button: HTMLButtonElement, game: Game): void {
  document.body.dataset.state = game.state;
  document.body.dataset.audio = String(game.audio);
  button.hidden = true;

  const subtitle = document.querySelector('.sub');
  if (subtitle) subtitle.textContent = 'Now playing. Pluck any string.';
  const message = document.querySelector('.msg');
  if (message) {
    message.textContent = game.audio
      ? 'Sound is on. Play the strings.'
      : 'Sound could not start. You can still pluck the strings and watch them swing.';
  }
}

/** The first click on `button` starts the game, with or without sound. */
export function setUpPlay(button: HTMLButtonElement, getAudio: () => Audio): void {
  button.addEventListener(
    'click',
    async () => {
      showPlaying(button, startPlaying(START, await getAudio().start()));
    },
    // Further clicks, even while sound is still starting, do nothing.
    { once: true },
  );
}
