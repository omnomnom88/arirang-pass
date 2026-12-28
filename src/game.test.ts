import { describe, expect, it } from 'vitest';
import { LEAD_IN_MS, RUN_MS, START, createRun, createRunClock, pause, resume, startPlaying, tick } from './game';
import { NOTES, type SmallNote } from './song';

const bigNotes = NOTES.filter((note) => note.size === 'big');
const smallNotes = NOTES.filter((note): note is SmallNote => note.size === 'small');

describe('a run', () => {
  it('lasts the lead-in and the whole song', () => {
    expect(LEAD_IN_MS).toBe(5400);
    expect(RUN_MS).toBe(5400 + 43_200);
  });

  it.each([
    [0, 'great'],
    [90, 'great'],
    [-90, 'great'],
    [91, 'good'],
    [220, 'good'],
    [-220, 'good'],
  ] as const)('judges a press %i ms from a note as %s, after the latency offset', (offset, judgement) => {
    expect(createRun().pluck(1, offset + 120, 120)).toEqual({ judgement });
  });

  it('hits nothing outside the window or on another string', () => {
    const run = createRun();
    expect(run.pluck(1, 221 + 120, 120)).toBeNull();
    expect(run.pluck(1, -221 + 120, 120)).toBeNull();
    for (const string of [2, 3, 4, 5, 6] as const) expect(run.pluck(string, 0, 0)).toBeNull();
    expect(run.hit.size).toBe(0);
  });

  it('scores each of the 32 big notes once, and carries on after misses', () => {
    const run = createRun();
    expect(bigNotes).toHaveLength(32);
    bigNotes.forEach((note, i) => {
      if (i % 3 === 1) return; // missed
      expect(run.pluck(note.string, note.timeMs, 0)).not.toBeNull();
      expect(run.pluck(note.string, note.timeMs, 0)).toBeNull();
      expect(run.pluck(note.string, note.timeMs + 100, 0)).toBeNull();
    });
    expect(run.hit.size).toBe(bigNotes.filter((_, i) => i % 3 !== 1).length);
  });

  it('gives each small note once, when due, only after its big note was hit', () => {
    const run = createRun();
    const played: SmallNote[] = [];
    // Frames every 20 ms; every second big note is hit.
    for (let now = -LEAD_IN_MS; now < RUN_MS; now += 20) {
      const big = bigNotes.findIndex((note) => note.timeMs === now);
      if (big >= 0 && big % 2 === 0) run.pluck(bigNotes[big]!.string, now, 0);
      const due = run.dueOrnaments(now, 0);
      for (const note of due) expect(now).toBe(note.timeMs);
      played.push(...due, ...run.dueOrnaments(now, 0));
    }
    const expected = smallNotes.filter((note) => bigNotes.indexOf(NOTES[note.precededBy] as never) % 2 === 0);
    expect(expected.length).toBeGreaterThan(0);
    expect(expected.length).toBeLessThan(smallNotes.length);
    expect(played).toEqual(expected);
  });

  it('still gives a small note whose big note was hit after it was due, within the latency', () => {
    const run = createRun();
    const small = smallNotes.find((note) => note.timeMs - NOTES[note.precededBy]!.timeMs === 300)!;
    const parent = NOTES[small.precededBy]!;
    run.dueOrnaments(parent.timeMs - 1, 200);
    expect(run.dueOrnaments(small.timeMs + 50, 200)).not.toContain(small);
    expect(run.pluck(parent.string, parent.timeMs + 400, 200)).not.toBeNull();
    expect(run.dueOrnaments(parent.timeMs + 400, 200)).toContain(small);
  });
});

describe('the run clock', () => {
  it('follows the audio clock while it runs, not the monotonic one', () => {
    let audio = 7000;
    let now = 100;
    const elapsed = createRunClock(true, () => audio, () => now);
    audio += 5400;
    now += 9999;
    expect(elapsed()).toBe(5400);
  });

  it('uses the monotonic clock when sound did not start, whatever the audio clock says', () => {
    let now = 100;
    const elapsed = createRunClock(false, () => 0, () => now);
    now += 5400;
    expect(elapsed()).toBe(5400);
  });

  it('carries on from the time reached when the audio clock stops and comes back', () => {
    let audio: number | null = 1000;
    let now = 0;
    const elapsed = createRunClock(true, () => audio, () => now);
    audio = 3000;
    expect(elapsed()).toBe(2000);
    audio = null;
    now = 50_000;
    expect(elapsed()).toBe(2000);
    now += 500;
    expect(elapsed()).toBe(2500);
    audio = 3100;
    expect(elapsed()).toBe(2500);
    audio += 100;
    expect(elapsed()).toBe(2600);
  });
});

describe('pause and resume', () => {
  const playing = startPlaying(START, true);
  const paused = pause(playing, 5000);
  const resuming = resume(paused);

  it.each([true, false])('pauses a playing game where it is (sound: %s)', (audio) => {
    expect(pause(startPlaying(START, audio), 5000)).toEqual({ state: 'paused', audio, songMs: 5000 });
  });

  it('does not pause a game that has not started or is already paused', () => {
    expect(pause(START, 5000)).toBe(START);
    expect(pause(paused, 9000)).toBe(paused);
    expect(pause(resuming, 9000)).toBe(resuming);
  });

  it.each([true, false])('resumes into a bar of 2700 ms (sound: %s)', (audio) => {
    expect(resume(pause(startPlaying(START, audio), 5000))).toEqual({
      state: 'resuming',
      audio,
      songMs: 5000,
      resumeBarMs: 2700,
    });
  });

  it('does not resume a game that is not paused, or restart the bar', () => {
    const partly = tick(resuming, 1000);
    expect(resume(partly)).toBe(partly);
    expect(partly.resumeBarMs).toBe(1700);
    expect(resume(START)).toBe(START);
    expect(resume(playing)).toBe(playing);
  });

  it('holds the song while paused', () => {
    expect(tick(paused, 60_000)).toEqual({ state: 'paused', audio: true, songMs: 5000 });
  });

  it('plays on from the same place after one tick of a bar', () => {
    expect(tick(resuming, 2700)).toEqual({ state: 'playing', audio: true, songMs: 5000 });
  });

  it('plays on from the same place after smaller ticks that add up to a bar', () => {
    let game = resuming;
    for (let i = 0; i < 26; i++) {
      game = tick(game, 100);
      expect(game).toMatchObject({ state: 'resuming', songMs: 5000, resumeBarMs: 2600 - i * 100 });
    }
    game = tick(game, 99);
    expect(game).toMatchObject({ state: 'resuming', songMs: 5000, resumeBarMs: 1 });
    game = tick(game, 1);
    expect(game).toEqual({ state: 'playing', audio: true, songMs: 5000 });
    expect(tick(game, 20)).toEqual({ state: 'playing', audio: true, songMs: 5020 });
  });

  it('skips nothing when a tick runs past the end of the bar', () => {
    expect(tick(resuming, 10_000).songMs).toBe(5000);
  });

  it('is not started afresh by Play', () => {
    expect(startPlaying(paused, false)).toBe(paused);
    expect(startPlaying(resuming, false)).toBe(resuming);
  });
});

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
