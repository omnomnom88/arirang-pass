import { describe, expect, it } from 'vitest';
import { START, startPlaying } from './game';

describe('startPlaying', () => {
  it('starts with sound when audio is ok', () => {
    expect(START.state).toBe('start');
    expect(startPlaying(START, true)).toEqual({ state: 'playing', audio: true });
  });

  it('starts silently when audio failed', () => {
    expect(startPlaying(START, false)).toEqual({ state: 'playing', audio: false });
  });

  it('leaves a game that is already playing as it is', () => {
    const playing = startPlaying(START, true);
    expect(startPlaying(playing, false)).toBe(playing);
  });
});
