import { describe, expect, it } from 'vitest';
import { parseLink } from './link';

describe('parseLink', () => {
  it('reads a link to the result', () => {
    expect(parseLink('?screen=result&hits=28')).toEqual({ screen: 'result', hits: 28 });
  });

  it.each(['', '?hits=28', '?screen=other&hits=28'])('asks for nothing with "%s"', (search) => {
    expect(parseLink(search)).toEqual({});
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
