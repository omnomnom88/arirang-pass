/** Song timing and note data from docs/spec.md § Data. No browser code here. */
export const BARS = 16;
export const THIRDS_PER_BAR = 9;
/** One third lasts 0.3 s. Kept in milliseconds so sums stay exact. */
export const THIRD_MS = 300;

export function songDurationSeconds(): number {
  return (BARS * THIRDS_PER_BAR * THIRD_MS) / 1000;
}

/** 1 is the lowest (leftmost) string, 6 the highest. */
export type StringNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface StringPitch {
  readonly name: string;
  readonly frequencyHz: number;
  /** Keyboard key that plucks the string, as shown on screen. */
  readonly key: string;
}

export const STRING_PITCHES: Readonly<Record<StringNumber, StringPitch>> = {
  1: { name: 'D4', frequencyHz: 293.66, key: 'S' },
  2: { name: 'E4', frequencyHz: 329.63, key: 'D' },
  3: { name: 'G4', frequencyHz: 392, key: 'F' },
  4: { name: 'A4', frequencyHz: 440, key: 'J' },
  5: { name: 'B4', frequencyHz: 493.88, key: 'K' },
  6: { name: 'D5', frequencyHz: 587.33, key: 'L' },
};

interface NoteBase {
  /** Time from the start of the song; the drum lead-in is not included. */
  readonly timeMs: number;
  readonly string: StringNumber;
}

export interface BigNote extends NoteBase {
  readonly size: 'big';
}

export interface SmallNote extends NoteBase {
  readonly size: 'small';
  /** Index in NOTES of the latest big note before this one. */
  readonly precededBy: number;
}

export type Note = BigNote | SmallNote;

/*
 * Melody reference: the traditional Korean folk song Arirang in its standard
 * "Bonjo" (Gyeonggi) form, known from Na Woon-gyu's 1926 film Arirang. It is
 * in the public domain. The reference transcription is in G, three beats to a
 * bar, 16 bars: the refrain "아리랑 아리랑 아라리요 / 아리랑 고개로 넘어간다"
 * (bars 1-8), then the first verse "나를 버리고 가시는 님은 / 십리도 못 가서
 * 발병난다" (bars 9-16). One "|" is a bar line:
 *
 *   D4 E4 D4 E4 | G4 A4 G4 A4 | B4 A4 B4 G4 E4 D4 | D4 E4 D4 E4 |
 *   G4 A4 G4 A4 | B4 A4 G4 E4 D4 E4 | G4 A4 G4 | G4 |
 *   D5 D5 | D5 B4 A4 | B4 A4 B4 G4 E4 D4 | D4 E4 D4 E4 |
 *   G4 A4 G4 A4 | B4 A4 G4 E4 D4 E4 | G4 A4 G4 | G4
 *
 * The melody's pentatonic notes (G A B D E) from D4 to D5 are exactly the six
 * strings, so nothing is transposed or substituted.
 *
 * Arrangement choices:
 * - One beat is three thirds (900 ms), one bar 9 thirds, the semachi feel.
 * - Rhythm is snapped to whole thirds. A long-short beat pair falls on thirds
 *   0 and 2 of its beat. The dotted opening figure (1.5 + 0.5 + 0.5 + 0.5
 *   beats) falls on thirds 0, 5, 6 and 8 of the bar.
 * - The transcription has 61 notes; the last G4 of bar 15 is left out, so the
 *   song has 60 and ends on the single G4 of bar 16.
 * - Big notes (the ones the player plucks) fall only on beats, so they are at
 *   least 900 ms apart. All other notes are small ornaments. Bars 6 and 14
 *   keep their middle beat small, giving 32 big and 28 small notes.
 */

type ArrangedNote = readonly [third: number, string: StringNumber, size: Note['size']];

const big = (third: number, string: StringNumber): ArrangedNote => [third, string, 'big'];
const small = (third: number, string: StringNumber): ArrangedNote => [third, string, 'small'];

// Bars that occur more than once.
const OPENING = [big(0, 1), small(5, 2), big(6, 1), small(8, 2)];
const RISE = [big(0, 3), small(5, 4), big(6, 3), small(8, 4)];
const TURN = [big(0, 5), small(2, 4), big(3, 5), small(5, 3), big(6, 2), small(8, 1)];
const CADENCE = [big(0, 5), small(2, 4), small(3, 3), small(5, 2), big(6, 1), small(8, 2)];
const CLOSE = [big(0, 3)];

const ARRANGEMENT: readonly (readonly ArrangedNote[])[] = [
  // Refrain
  OPENING,
  RISE,
  TURN,
  OPENING,
  RISE,
  CADENCE,
  [big(0, 3), small(5, 4), big(6, 3)],
  CLOSE,
  // Verse
  [big(0, 6), big(6, 6)],
  [big(0, 6), big(3, 5), big(6, 4)],
  TURN,
  OPENING,
  RISE,
  CADENCE,
  [big(0, 3), small(5, 4)],
  CLOSE,
];

function buildNotes(): readonly Note[] {
  const notes: Note[] = [];
  let lastBig = -1;
  ARRANGEMENT.forEach((bar, barIndex) => {
    for (const [third, string, size] of bar) {
      const timeMs = (barIndex * THIRDS_PER_BAR + third) * THIRD_MS;
      if (size === 'big') {
        lastBig = notes.length;
        notes.push({ timeMs, string, size });
      } else {
        notes.push({ timeMs, string, size, precededBy: lastBig });
      }
    }
  });
  return notes;
}

/** All notes of the song, in chronological order. */
export const NOTES: readonly Note[] = buildNotes();
