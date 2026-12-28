/** The game's state and how it changes. No browser code here. */

export interface Game {
  readonly state: 'start' | 'playing';
  /** False when sound could not start: the game then plays silently. */
  readonly audio: boolean;
}

export const START: Game = { state: 'start', audio: false };

/** Play was pressed, and sound did or did not start. A game already playing stays as it is. */
export function startPlaying(game: Game, audio: boolean): Game {
  return game.state === 'playing' ? game : { state: 'playing', audio };
}
