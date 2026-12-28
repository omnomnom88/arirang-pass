# Arirang Pass

> A calm browser rhythm game: pluck a six-string gayageum to Arirang with live drums while your hits paint an ink mountain pass.

_Written from a Flow Factory kickoff interview. Each line names the answer it came from (Q3) or the pitch; the interview is at the end. Flow Factory's Planner plans the work from this document, so change it here when the plan changes._

## Goal

A first-time player finishes the 43.2-second Arirang in the browser, cannot fail, and ends with an ink painting of a mountain pass built from their hits (32 strokes, red sun if all 32). (pitch)

## Users

- Someone who has never played music and wants an easy, pleasant first try on a laptop or phone browser. (pitch)
- Players using only the keyboard, with sound off, or with reduced-motion settings. (pitch)

## Main flows

### 1. Start and try the strings

1. Open the page: see the title 아리랑 · Arirang, six strings with keys S D F J K L, and one Play button.
2. Press a key or click/tap a string: it sounds (first gesture unlocks audio) and the string swings.
3. Press Play: sound is on and the song starts.

**Done when:** Start screen shows title, 6 labelled strings and one Play button; plucking before Play makes sound; Play starts the song with audio running. (pitch, Q1)

### 2. Play the song

1. Hear two bars of drums alone (jing on step 1).
2. Watch big notes (large, dark) and small notes (small, pale) glide down the strings, appearing 3.6 s early.
3. Pluck the string when a note reaches the line: hit within 0.22 s (Great ≤0.09 s, Good ≤0.22 s).
4. On a hit see the string swing and darken, its key light up, and one brush stroke appear in the painting; hear the note and any small note before the next big note.
5. On a miss hear nothing, no stroke is added, and the song continues.
6. Press Escape or the pause button to pause; on resume hear one bar of drums first.

**Done when:** 32 big notes are scoreable, 28 small notes sound only after a hit big note; an unneeded pluck gives a muted sound with no penalty; drums stay in time with notes, also after pause. (pitch)

### 3. See the result

1. After bar 16 rings out, the result screen appears.
2. See the finished painting large with text like '28 of 32 notes'.
3. If all 32 were hit, see a red sun over the pass.
4. Press Play again to restart.

**Done when:** Result shows 'N of 32 notes' and one Play again button; red sun present only when N = 32; doing nothing gives '0 of 32 notes' with no errors. (pitch, Q4)

### 4. Open a moment by link

1. Open /?at=12.5&freeze=1: the game stands still at 12.5 s.
2. Open /?auto=1: the song plays itself perfectly.
3. Open /?screen=result&hits=28: the result for 28 hits shows.

**Done when:** Each URL renders the described state deterministically for screenshots and tests; auto=1 yields 32 of 32 and a complete painting. (pitch)

## Data

- Song data exactly as in the pitch: 16 bars of 9 thirds (0.3 s each), 60 notes (32 big, 28 small), 43.2 s; strings 1–6 = D4 E4 G4 A4 B4 D5. Big notes never overlap and are ≥0.9 s apart. (pitch)
- Drum pattern: semachi over 9 steps (janggu deong, –, –, deong, –, deok, kung, deok, –), plus buk and jing per the bar table; two lead-in bars before the song. (pitch)
- Pure, unit-tested functions without browser code: song data, drum pattern, note timing, hit judgement, painting progress. (pitch)

## Look and feel

Korean ink painting: celadon-grey paper, ink-black strings and notes, deep indigo for the played string, red sun the only other color. All drawn in code; no particles, glow, shake or moving background. Strings have wooden bridges and keys at the pluck line. (pitch)

## Technology

- TypeScript + Vite static site, 2D canvas for the game, HTML for buttons/title/result, Web Audio API for all sound (Karplus-Strong strings, synthesized drums); no assets (pitch)
- Tests run with `npm test`

## Quality bar

- Strings, notes and keys are never covered by anything at any moment; the painting area is beside the strings in wide windows and above them in narrow ones and never overlaps. (pitch)
- Layouts verified at 1280×720 and 390×844; smooth on an ordinary laptop without a GPU. (pitch)
- Pitch accurate within 5 cents; drums clearly quieter than strings; timing follows the audio clock. (pitch)
- Keyboard-only and sound-off playable; big/small notes differ in size; reduced motion gives smaller swings and strokes without animation. (pitch)

## Not in v1

- Other songs or instruments, difficulty levels, song editor, recording, sharing, leaderboards, lyrics, multiplayer, mobile app. (pitch)
- Server, accounts, saved data, image or audio files, WebGL. (pitch)
- Lives, combos, speed-ups, flashing messages, latency calibration. (pitch, Q2)

## Assumptions

- Because audio may be blocked, the Play button (and first string pluck) resumes the AudioContext; the start screen shows a short line 'Sound will turn on when you press Play' before Play. If audio still cannot start, the game plays silently rather than failing. (Q1)
- Timing uses the audio clock for note schedule; a fixed input/output latency offset is read from AudioContext.outputLatency (baseLatency fallback) and subtracted when judging hits. No calibration screen. (Q2)
- In narrow windows the painting sits above the strings at about 30% of window height, while strings keep the rest; it never overlaps them. (Q3)
- Result screen offers only the painting, the score and Play again; no share, save or other buttons. (Q4)
- Strokes appear in fixed song order: the nth hit big note adds stroke n's position of its own index, so missed notes leave gaps in place. (pitch)

## Screens

Clickable mockups of the main flows, approved in the kickoff. Build the screens from them, with the colors, fonts and radius in [mockups/tokens.css](mockups/tokens.css).

- Start and try the strings: [f1-start-and-try-the-strings.html](mockups/f1-start-and-try-the-strings.html)
- Play the song: [f2-play-the-song.html](mockups/f2-play-the-song.html)
- See the result: [f3-see-the-result.html](mockups/f3-see-the-result.html)
- Open a moment by link: [f4-open-a-moment-by-link.html](mockups/f4-open-a-moment-by-link.html)

## Appendix: the interview

**Pitch:** # Arirang Pass Arirang Pass is a small, calm rhythm game for the browser. You play one beautiful, easy song, the Korean folk song Arirang, on a simplified gayageum (a Korean silk-string zither) with six strings, accompanied by Korean drums. Notes glide down the strings as in Guitar Hero, and you pluck each one when it reaches the line. While you play, your notes paint an ink landscape of a mountain pass, the one the song is about. Someone who has never played music should enjoy the first try and finish the song. It takes under a minute, and you can't fail. ## Main flows 1. **Start.** The start screen shows the title (아리랑 · Arirang), the six strings with their keys, and one Play button. The strings can already be plucked to try them. Play also turns on the sound. 2. **Play the song.** The drums play two bars alone, then you join in as notes glide down the strings. Pluck the right string when a note reaches the line. A hit sounds the note and adds one brush stroke to the painting. A missed note stays silent, leaves its stroke out, and the song goes on. 3. **See the result.** The finished painting is shown large with "28 of 32 notes" and one Play again button. With all 32 notes, a red sun rises over the pass. Escape or a small pause button pauses. Resuming gives one bar of drums first. ## Playing - Six vertical strings, lowest on the left. Keys: S, D, F, J, K, L. Clicking or tapping a string works too. - Each string shows its key at the pluck line, near the bottom. Each has a small wooden bridge, like the real instrument. - Notes appear 3.6 seconds before they are due. - **Big notes** are the ones you play. There are 32, never two at once, and always at least 0.9 seconds apart. - **Small notes** are ornaments the game plays for you. They sound only if you hit the big note before them, so good playing makes the full melody bloom. They are drawn small and pale. - Within 0.09 seconds is "Great", within 0.22 seconds is "Good". Both count as a hit. Anything else is a miss. 

| | Question | Answer |
|---|---|---|
| Q1 | What should happen with sound when the page first loads on a touch phone or browser that blocks audio? | Ask for sound before Play |
| Q2 | How should the note timing handle audio delay on different devices? | You decide (see the assumptions) |
| Q3 | In narrow windows (390 × 844), how large should the painting be during play? | You decide (see the assumptions) |
| Q4 | What does the result screen offer besides Play again? | You decide (see the assumptions) |
