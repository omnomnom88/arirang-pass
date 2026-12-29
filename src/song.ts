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
 * Melody reference: the traditional Korean folk song Doraji Taryeong
 * (도라지타령), no composer credited, as engraved in the "악보" (score) section
 * of the Korean Wikipedia article "도라지타령", revision 42806622 of 2026-11-11:
 * https://ko.wikipedia.org/w/index.php?title=%EB%8F%84%EB%9D%BC%EC%A7%80%ED%83%80%EB%A0%B9&oldid=42806622
 *
 * The score is in F major, 9/8, 28 bars of which four make a line.
 *
 * Arrangement choices (original, made for Arirang Pass):
 * - 16 of the 28 bars, so that the drums and the length are the same as for
 *   Arirang: score bars 1-8 "도라지 도라지 백도라지 / 심심산천에 백도라지", then
 *   bars 17-24, "에헤요 …" and "에야라난다 지화자 좋다".
 * - Transposed up a whole tone, F to G: C4 D4 F4 G4 A4 C5 become D4 E4 G4 A4
 *   B4 D5, the six strings.
 * - The one substitution: the score's D5 (bars 3 and 23) would be E5, above
 *   the top string, and is played on the top string, D5.
 * - One eighth of the score is one third (300 ms), so the rhythm is unchanged.
 *   Tied notes are one pluck; slurred notes are separate plucks. Rests add no
 *   note. The score's tempo is not used.
 * - Big notes fall only on beats. Score bars 6, 17, 18, 21 and 23 keep their
 *   middle beat small, giving 32 big and 20 small notes.
 */
const DORAJI_ARRANGEMENT: readonly (readonly ArrangedNote[])[] = [
  // Each comment is the bar's number in the score and its LilyPond source there.
  [big(0, 5), big(3, 5), big(6, 5)], // 1: a4. a4. a4.
  [big(0, 5), small(5, 4), big(6, 3)], // 2: a4. ~ a4 g8 f4.
  [big(0, 6), big(6, 6), small(8, 6)], // 3: c'4. ~ c4. d4 ( c8 )
  [big(0, 5), small(5, 4), big(6, 3)], // 4: a4. ~ ( a4 g8 ) f4.
  [big(0, 4), small(2, 5), big(3, 5)], // 5: g4 (a8) a4. ~ a4.
  [big(0, 4), small(2, 5), small(3, 4), small(5, 3), big(6, 2), small(7, 1)], // 6: g4 ( a8 ) g4 ( f8 ) d8 ( c4 )
  [big(0, 2), big(3, 3), small(8, 2)], // 7: d4. f4. ~ f4 d8
  [big(0, 1)], // 8: c4. ~ c4. r4.
  [big(0, 2), small(3, 2), small(5, 3), big(6, 1)], // 17: d4. d4 ( f8 ) c4.
  [big(0, 2), small(3, 2), small(5, 3), big(6, 1)], // 18: d4. d4 ( f8 ) c4.
  [big(0, 3), big(3, 3), small(8, 4)], // 19: f4. f4. ~ ( f4 g8 )
  [big(0, 3), big(6, 4)], // 20: f4. ~ ( f4. g4. )
  [big(0, 5), small(3, 5), big(6, 5)], // 21: a4. a4. a4.
  [big(0, 5), small(5, 4), big(6, 3)], // 22: a4. ~ ( a4 g8 ) f4.
  [big(0, 6), small(2, 6), small(3, 6), big(6, 6), small(8, 6)], // 23: c'4 c8 c4. ( d4 c8 )
  [big(0, 5), small(5, 4), big(6, 3)], // 24: a4. ~ ( a4 g8 ) f4.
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
