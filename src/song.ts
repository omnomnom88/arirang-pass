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
  /** Index in the song's notes of the latest big note before this one. */
  readonly precededBy: number;
}

export type Note = BigNote | SmallNote;

/*
 * Melody reference: the traditional Korean folk song Arirang, as engraved in
 * the "Musical score" section of the English Wikipedia article "Arirang",
 * revision 1390386783 of 2026-12-09:
 * https://en.wikipedia.org/w/index.php?title=Arirang&oldid=1390386783
 *
 * The score is in F major, 9/8, 16 bars: the refrain "아리랑 아리랑 아라리요 /
 * 아리랑 고개로 넘어간다" (bars 1-8), then the first verse "나를 버리고 가시는
 * 님은 / 십리도 못 가서 발병난다" (bars 9-16).
 *
 * Arrangement choices:
 * - Transposed up a whole tone, F to G: C4 D4 F4 G4 A4 C5 become D4 E4 G4 A4
 *   B4 D5, exactly the six strings. No note is substituted.
 * - One eighth of the score is one third (300 ms), so the rhythm is unchanged:
 *   no note is moved.
 * - Tied notes are one pluck; slurred notes are separate plucks. Rests add no
 *   note. This gives the score's 60 notes, none added or left out.
 * - The score's tempo is not used: docs/spec.md sets 0.3 s per third.
 * - Big notes (the ones the player plucks) fall only on beats (thirds 0, 3 and
 *   6 of a bar), so they are at least 900 ms apart. All other notes are small
 *   ornaments. Bars 6, 11 and 14 also keep their middle beat small, giving 32
 *   big and 28 small notes.
 */

type ArrangedNote = readonly [third: number, string: StringNumber, size: Note['size']];

const big = (third: number, string: StringNumber): ArrangedNote => [third, string, 'big'];
const small = (third: number, string: StringNumber): ArrangedNote => [third, string, 'small'];

// Bars that occur more than once.
const OPENING = [big(0, 1), small(5, 2), big(6, 1), small(8, 2)];
const RISE = [big(0, 3), small(5, 4), big(6, 3), small(8, 4)];
const REST = [big(0, 1), small(5, 2), big(6, 1), small(7, 2)];
const CADENCE = [big(0, 5), small(2, 4), small(3, 3), small(5, 2), big(6, 1), small(8, 2)];
const LINE_END = [big(0, 3), small(5, 4), big(6, 3)];
const CLOSE = [big(0, 3)];

const ARRANGEMENT: readonly (readonly ArrangedNote[])[] = [
  // Refrain
  OPENING,
  RISE,
  [big(0, 5), big(3, 4), small(4, 5), small(5, 4), big(6, 3), small(8, 2)],
  REST,
  RISE,
  CADENCE,
  LINE_END,
  CLOSE,
  // Verse
  [big(0, 6), big(6, 6)],
  [big(0, 6), big(3, 5), big(6, 4)],
  [big(0, 5), small(3, 4), small(5, 5), big(6, 3), small(8, 2)],
  REST,
  RISE,
  CADENCE,
  LINE_END,
  CLOSE,
];

/*
 * Melody source: Doraji Taryeong (도라지 타령), a traditional Korean folk song
 * from the Gyeonggi region with no known composer.
 *
 * Arrangement: original, made for Arirang Pass (see docs/spec.md § Songs). It is
 * a free, simplified adaptation for the six strings, not a transcription of a
 * published score or recording.
 *
 * - 16 bars of 9 thirds in semachi, like Arirang, so the drums and the length
 *   are the same: verse (bars 1-8), then refrain (bars 9-16).
 * - Each four-bar phrase has 3, 2, 2 and 1 big notes: 32 in all, only on beats.
 */
const DORAJI_ARRANGEMENT: readonly (readonly ArrangedNote[])[] = [
  // 도라지 도라지 백도라지
  [big(0, 4), big(3, 4), big(6, 4)],
  [big(0, 5), small(3, 6), small(5, 5), big(6, 4), small(8, 3)],
  [big(0, 5), small(2, 4), big(3, 3), small(6, 2), small(8, 1)],
  [big(0, 2), small(5, 1), small(7, 2)],
  // 심심산천에 백도라지
  [big(0, 4), big(3, 4), big(6, 5)],
  [big(0, 6), small(2, 5), small(3, 4), big(6, 5), small(8, 4)],
  [big(0, 3), small(2, 4), big(3, 3), small(5, 2)],
  [big(0, 1), small(5, 2)],
  // 에헤요 에헤요 에헤야
  [big(0, 6), big(3, 6), big(6, 5)],
  [big(0, 6), small(3, 5), small(5, 6), big(6, 5), small(8, 4)],
  [big(0, 4), small(2, 5), big(3, 4), small(6, 3), small(8, 2)],
  [big(0, 2), small(5, 3), small(7, 4)],
  // 네가 내 간장 스리살살 다 녹인다
  [big(0, 4), big(3, 4), big(6, 5)],
  [big(0, 5), small(3, 4), small(5, 3), big(6, 4), small(8, 5)],
  [big(0, 3), small(2, 4), big(3, 2), small(5, 3), small(6, 2)],
  [big(0, 1)],
];

function buildNotes(arrangement: readonly (readonly ArrangedNote[])[]): readonly Note[] {
  const notes: Note[] = [];
  let lastBig = -1;
  arrangement.forEach((bar, barIndex) => {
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

export interface Song {
  /** The value of the song's choice on the start screen. */
  readonly id: 'arirang' | 'doraji';
  readonly title: string;
  /** All notes of the song, in chronological order. */
  readonly notes: readonly Note[];
}

export const ARIRANG: Song = { id: 'arirang', title: 'Arirang', notes: buildNotes(ARRANGEMENT) };
export const DORAJI: Song = { id: 'doraji', title: 'Doraji Taryeong', notes: buildNotes(DORAJI_ARRANGEMENT) };

/** The song with this id; Arirang, the default, for any other value. */
export function songById(id: string | undefined): Song {
  return id === DORAJI.id ? DORAJI : ARIRANG;
}

/** Arirang's notes: the chart wherever no song is named. */
export const NOTES: readonly Note[] = ARIRANG.notes;

/** The length of notes[i] in thirds: up to the next note, or for the last one the song's end. */
export function noteLengthThirds(i: number, notes: readonly Note[] = NOTES): number {
  const endMs = notes[i + 1]?.timeMs ?? songDurationSeconds() * 1000;
  return (endMs - notes[i]!.timeMs) / THIRD_MS;
}
