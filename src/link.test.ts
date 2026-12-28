import { describe, expect, it } from 'vitest';
import { parseLink } from './link';

describe('parseLink', () => {
  it('reads a link to the result', () => {
    expect(parseLink('?screen=result&hits=28')).toEqual({ screen: 'result', hits: 28 });
  });

  it.each(['', '?hits=28', '?screen=other&hits=28'])('asks for nothing with "%s"', (search) => {
    expect(parseLink(search)).toEqual({});
  });

  it('reads a link to a frozen moment', () => {
    expect(parseLink('?at=12.5&freeze=1')).toStrictEqual({ at: 12.5, freeze: true });
  });

  it.each(['?at=12.5', '?freeze=1', '?at=12.5&freeze=0'])('does not freeze with "%s"', (search) => {
    expect(parseLink(search)).toEqual({});
  });

  it.each([
    ['-3', 0],
    ['999', 43.2],
    ['abc', 0],
  ])('keeps at=%s within the song: %f', (param, at) => {
    expect(parseLink(`?at=${param}&freeze=1`)).toEqual({ at, freeze: true });
  });

  it.each([
    ['&hits=99', 32],
    ['&hits=-1', 0],
    ['&hits=abc', 0],
    ['&hits=', 0],
    ['&hits=2.5', 2],
    ['', 0],
  ])('keeps the hits of "%s" within the painting: %i', (param, hits) => {
    expect(parseLink(`?screen=result${param}`)).toEqual({ screen: 'result', hits });
  });
});
