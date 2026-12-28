// @vitest-environment node
// Runs without a DOM, so the song data cannot depend on the browser.
import { describe, expect, it } from 'vitest';
import { NOTES, STRING_PITCHES, noteLengthThirds, songDurationSeconds, type SmallNote } from './song';

const bigNotes = NOTES.filter((note) => note.size === 'big');
const smallNotes = NOTES.filter((note): note is SmallNote => note.size === 'small');

describe('song timing', () => {
  it('lasts 16 bars of 9 thirds of 0.3 s: 43.2 s', () => {
    expect(songDurationSeconds()).toBe(43.2);
  });
});

describe('note length', () => {
  it('counts the thirds from a note to the next one', () => {
    expect(noteLengthThirds(0)).toBe(5);
    // Bar 6 opens with a note on third 0 and the next on third 2.
    const index = NOTES.findIndex((note) => note.timeMs === 5 * 2700);
    expect(NOTES[index + 1]!.timeMs - NOTES[index]!.timeMs).toBe(600);
    expect(noteLengthThirds(index)).toBe(2);
  });

  it('counts the last note to the end of the song', () => {
    expect(NOTES.at(-1)!.timeMs).toBe(40_500);
    expect(noteLengthThirds(NOTES.length - 1)).toBe(9);
  });
});

describe('string pitches', () => {
  it('maps strings 1-6 to their names, frequencies and keys', () => {
    expect(STRING_PITCHES).toEqual({
      1: { name: 'D4', frequencyHz: 293.66, key: 'S' },
      2: { name: 'E4', frequencyHz: 329.63, key: 'D' },
      3: { name: 'G4', frequencyHz: 392, key: 'F' },
      4: { name: 'A4', frequencyHz: 440, key: 'J' },
      5: { name: 'B4', frequencyHz: 493.88, key: 'K' },
      6: { name: 'D5', frequencyHz: 587.33, key: 'L' },
    });
  });
});

describe('song notes', () => {
  it('has 60 notes: 32 big and 28 small', () => {
    expect(NOTES).toHaveLength(60);
    expect(bigNotes).toHaveLength(32);
    expect(smallNotes).toHaveLength(28);
  });

  it('keeps consecutive big notes at least 900 ms apart', () => {
    for (let i = 1; i < bigNotes.length; i++) {
      expect(bigNotes[i].timeMs - bigNotes[i - 1].timeMs).toBeGreaterThanOrEqual(900);
    }
  });

  it('puts every note on a string and on a third within the song', () => {
    for (const note of NOTES) {
      expect([1, 2, 3, 4, 5, 6]).toContain(note.string);
      expect(Number.isInteger(note.timeMs)).toBe(true);
      expect(note.timeMs % 300).toBe(0);
      expect(note.timeMs).toBeGreaterThanOrEqual(0);
      expect(note.timeMs).toBeLessThan(43200);
    }
  });

  it('is sorted chronologically', () => {
    const times = NOTES.map((note) => note.timeMs);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it('links each of the 28 small notes to the big note before it', () => {
    expect(smallNotes).toHaveLength(28);
    for (const note of smallNotes) {
      const previous = NOTES[note.precededBy];
      expect(previous?.size).toBe('big');
      expect(previous.timeMs).toBeLessThan(note.timeMs);
      const between = bigNotes.filter((b) => b.timeMs > previous.timeMs && b.timeMs <= note.timeMs);
      expect(between).toEqual([]);
    }
  });

  it('opens with the Arirang phrase "아리랑 아리랑 아라리요" in pitch and time', () => {
    // Reference: bars 1-4 of the score in the "Musical score" section of
    // https://en.wikipedia.org/w/index.php?title=Arirang&oldid=1390386783
    // Its LilyPond source is quoted above each bar. The expected notes are
    // transposed from F to G, with one eighth = 300 ms and ties as one note.
    const opening = NOTES.filter((note) => note.timeMs < 4 * 2700).map(
      (note) => `${STRING_PITCHES[note.string].name}@${note.timeMs}`,
    );
    expect(opening).toEqual([
      // 아리랑: c4. ~ c4 d8 c4 ( d8 )
      'D4@0', 'E4@1500', 'D4@1800', 'E4@2400',
      // 아리랑: f4. ~ f4 g8 f4 ( g8 )
      'G4@2700', 'A4@4200', 'G4@4500', 'A4@5100',
      // 아라리: a4. g8( a g) f4 ( d8 )
      'B4@5400', 'A4@6300', 'B4@6600', 'A4@6900', 'G4@7200', 'E4@7800',
      // 요: c4. ~ ( c4 d8 c d ) r8
      'D4@8100', 'E4@9600', 'D4@9900', 'E4@10200',
    ]);
  });
});
