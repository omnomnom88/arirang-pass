/** Opening a moment of the game by link, such as /?screen=result&hits=28. */
import { strokeSlots } from './painting';
import { songDurationSeconds } from './song';

/**
 * What a link asks to open; empty for the normal start screen. `at` is the second of the song at
 * which a frozen game stands still.
 */
export type Link =
  | { screen: 'result'; hits: number; at?: undefined; freeze?: undefined; auto?: undefined }
  | { screen?: undefined; hits?: undefined; at: number; freeze: true; auto?: undefined }
  | { screen?: undefined; hits?: undefined; at?: undefined; freeze?: undefined; auto: true }
  | { screen?: undefined; hits?: undefined; at?: undefined; freeze?: undefined; auto?: undefined };

/** The number of parts of the painting. */
const PARTS = strokeSlots(new Set()).length;

/** `value` as a number from 0 to `max`; a missing value, or one that is not a number, is 0. */
const within = (value: string | null, max: number) => Math.min(Math.max(Number(value) || 0, 0), max);

/**
 * Reads a page's query string. `screen=result` shows the result for `hits` parts of the painting.
 * `at` with `freeze=1` stands the game still at that second of the song; either alone does nothing.
 * `auto=1` lets the song play itself. Of several, the first in this list wins.
 */
export function parseLink(search: string): Link {
  const params = new URLSearchParams(search);
  if (params.get('screen') === 'result') {
    return { screen: 'result', hits: Math.trunc(within(params.get('hits'), PARTS)) };
  }
  if (params.has('at') && params.get('freeze') === '1') {
    return { at: within(params.get('at'), songDurationSeconds()), freeze: true };
  }
  if (params.get('auto') === '1') return { auto: true };
  return {};
}
