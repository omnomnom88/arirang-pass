// @vitest-environment node
// Runs without a DOM, so the song data cannot depend on the browser.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ARIRANG,
  DORAJI,
  NOTES,
  STRING_PITCHES,
  THIRDS_PER_BAR,
  THIRD_MS,
  noteLengthThirds,
  songById,
  songDurationSeconds,
  type SmallNote,
  type Song,
} from './song';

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

/** A chart bar by bar, each note as third and string number, with * on a big one. */
function chart(song: Song): string[] {
  return Array.from({ length: 16 }, (_, bar) =>
    song.notes
      .filter((note) => Math.floor(note.timeMs / (THIRDS_PER_BAR * THIRD_MS)) === bar)
      .map((note) => `${(note.timeMs / THIRD_MS) % THIRDS_PER_BAR}:${note.string}${note.size === 'big' ? '*' : ''}`)
      .join(' '),
  );
}

describe('the two songs', () => {
  it('are Arirang, the default, and Doraji Taryeong', () => {
    expect(songById(undefined)).toBe(ARIRANG);
    expect(songById('arirang')).toBe(ARIRANG);
    expect(songById('doraji')).toBe(DORAJI);
    expect(NOTES).toBe(ARIRANG.notes);
  });

  it('keep Arirang’s chart as it was', () => {
    const opening = '0:1* 5:2 6:1* 8:2';
    const rise = '0:3* 5:4 6:3* 8:4';
    const rest = '0:1* 5:2 6:1* 7:2';
    const cadence = '0:5* 2:4 3:3 5:2 6:1* 8:2';
    const lineEnd = '0:3* 5:4 6:3*';
    expect(chart(ARIRANG)).toEqual([
      opening, rise, '0:5* 3:4* 4:5 5:4 6:3* 8:2', rest, rise, cadence, lineEnd, '0:3*',
      '0:6* 6:6*', '0:6* 3:5* 6:4*', '0:5* 3:4 5:5 6:3* 8:2', rest, rise, cadence, lineEnd, '0:3*',
    ]); // prettier-ignore
  });

  it('give Doraji the melody of the cited score in pitch and time', () => {
    // Reference: bars 1-8 and 17-24 of the score in the "악보" section of
    // https://ko.wikipedia.org/w/index.php?title=%EB%8F%84%EB%9D%BC%EC%A7%80%ED%83%80%EB%A0%B9&oldid=42806622
    // Its LilyPond source is quoted beside each bar. The expected notes are
    // transposed from F to G (D5 stays on the top string), one eighth is one
    // third (300 ms) and ties are one note.
    const bars = Array.from({ length: 16 }, (_, bar) =>
      DORAJI.notes
        .filter((note) => Math.floor(note.timeMs / 2700) === bar)
        .map((note) => `${STRING_PITCHES[note.string].name}@${note.timeMs - bar * 2700}`)
        .join(' '),
    );
    expect(bars).toEqual([
      'B4@0 B4@900 B4@1800', // a4. a4. a4.
      'B4@0 A4@1500 G4@1800', // a4. ~ a4 g8 f4.
      'D5@0 D5@1800 D5@2400', // c'4. ~ c4. d4 ( c8 )
      'B4@0 A4@1500 G4@1800', // a4. ~ ( a4 g8 ) f4.
      'A4@0 B4@600 B4@900', // g4 (a8) a4. ~ a4.
      'A4@0 B4@600 A4@900 G4@1500 E4@1800 D4@2100', // g4 ( a8 ) g4 ( f8 ) d8 ( c4 )
      'E4@0 G4@900 E4@2400', // d4. f4. ~ f4 d8
      'D4@0', // c4. ~ c4. r4.
      'E4@0 E4@900 G4@1500 D4@1800', // d4. d4 ( f8 ) c4.
      'E4@0 E4@900 G4@1500 D4@1800', // d4. d4 ( f8 ) c4.
      'G4@0 G4@900 A4@2400', // f4. f4. ~ ( f4 g8 )
      'G4@0 A4@1800', // f4. ~ ( f4. g4. )
      'B4@0 B4@900 B4@1800', // a4. a4. a4.
      'B4@0 A4@1500 G4@1800', // a4. ~ ( a4 g8 ) f4.
      'D5@0 D5@600 D5@900 D5@1800 D5@2400', // c'4 c8 c4. ( d4 c8 )
      'B4@0 A4@1500 G4@1800', // a4. ~ ( a4 g8 ) f4.
    ]);
  });

  it('are the only songs in the spec, which credits each one’s source and the arrangement', () => {
    const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
    const spec = read('docs/spec.md');
    const section = spec.split('\n## Songs\n')[1]!.split('\n## ')[0]!;
    const rows = section.split('\n').filter((line) => line.startsWith('|')).slice(2);
    expect(rows.map((row) => row.split('|')[1]!.trim())).toEqual([
      'Arirang (default)',
      'Doraji Taryeong (도라지 타령)',
    ]);
    const source =
      'https://ko.wikipedia.org/w/index.php?title=%EB%8F%84%EB%9D%BC%EC%A7%80%ED%83%80%EB%A0%B9&oldid=42806622';
    expect(rows[1]).toContain(source);
    expect(rows[1]).toContain('Original arrangement made for Arirang Pass');
    expect(read('src/song.ts')).toContain(source);
    expect(spec).toContain('Songs other than Arirang and Doraji Taryeong');
  });

  it('give Doraji 32 big notes, at least 900 ms apart and on beats, in under a minute', () => {
    const big = DORAJI.notes.filter((note) => note.size === 'big');
    expect(big).toHaveLength(32);
    for (const [i, note] of big.entries()) {
      expect(note.timeMs % 900).toBe(0);
      if (i) expect(note.timeMs - big[i - 1]!.timeMs).toBeGreaterThanOrEqual(900);
    }
    expect(DORAJI.notes.at(-1)!.timeMs).toBeLessThan(songDurationSeconds() * 1000);
    expect(songDurationSeconds()).toBeLessThan(60);
  });

  it('link each of Doraji’s small notes to the big note before it', () => {
    DORAJI.notes.forEach((note, i) => {
      if (note.size !== 'small') return;
      expect(note.precededBy).toBe(DORAJI.notes.slice(0, i).map((n) => n.size).lastIndexOf('big'));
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
