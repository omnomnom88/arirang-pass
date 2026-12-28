/** Opening a moment of the game by link, such as /?screen=result&hits=28. */
import { strokeSlots } from './painting';

/** What a link asks to open; empty for the normal start screen. */
export type Link = { screen: 'result'; hits: number } | { screen?: undefined; hits?: undefined };

/** The number of parts of the painting. */
const PARTS = strokeSlots(new Set()).length;

/**
 * Reads a page's query string. `hits` is kept between 0 and the number of parts; a missing value,
 * or one that is not a number, is 0.
 */
export function parseLink(search: string): Link {
  const params = new URLSearchParams(search);
  if (params.get('screen') !== 'result') return {};
  const hits = Math.trunc(Number(params.get('hits'))) || 0;
  return { screen: 'result', hits: Math.min(Math.max(hits, 0), PARTS) };
}
