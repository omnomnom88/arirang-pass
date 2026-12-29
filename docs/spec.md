# Arirang Pass

> A calm browser rhythm game: pluck a six-string gayageum to Arirang (or Doraji Taryeong) with drums while your hits reveal an ink mountain pass.

_Written from a Flow Factory kickoff interview. Each line names the answer it came from (Q3) or the pitch; the interview is at the end. Flow Factory's Planner plans the work from this document, so change it here when the plan changes._

## Goal

A first-time player finishes the 43.2-second Arirang in the browser, cannot fail, and ends with an ink painting of a mountain pass revealed by their hits (32 parts, red sun if all 32). (pitch)

Besides Arirang, the player may choose exactly one other song, Doraji Taryeong, which plays by the same rules (see [Songs](#songs)). (FF-41)

## Users

- Someone who has never played music and wants an easy, pleasant first try on a laptop or phone browser. (pitch)
- Players using only the keyboard, with sound off, or with reduced-motion settings. (pitch)

## Main flows

### 1. Start and try the strings

1. Open the page: see the title 아리랑 · Arirang, six strings with keys S D F J K L, and one Play button (disabled until all image and sound files have loaded).
2. Press a key or click/tap a string: its recorded pluck sounds (first gesture unlocks audio) and the string swings.
3. Press Play: sound is on and the song starts.
4. Before Play, a choice under the title offers Arirang (selected by default) and Doraji Taryeong. While a song runs the choice is locked and shows which song plays; Play again repeats the same song, and reloading the page brings the choice back. (FF-41)

**Done when:** Start screen shows title, 6 labelled strings and one Play button; plucking makes the string's .ogg sound; Play is enabled only after all files loaded and starts the song with audio running. (pitch, Q1, Q2)

### 2. Play the song

1. Hear two bars of drums alone (jing on step 1), played from the drum files.
2. Watch big notes (large, dark) and small notes (small, pale) glide down the strings, appearing 3.6 s early.
3. Pluck the string when a note reaches the line: hit within 0.22 s (Great ≤0.09 s, Good ≤0.22 s).
4. On a hit see the string swing and darken, its key light up, and one more of the 32 brush-shaped parts of the painting revealed; hear the note and any small note before the next big note.
5. On a miss hear nothing, that part stays hidden, and the song continues.
6. Press Escape or the pause button to pause; on resume hear one bar of drums first.

**Done when:** 32 big notes are scoreable, 28 small notes sound only after a hit big note; a pluck with no note due plays the string quietly and cuts it short, no penalty; long notes (length 5+) get vibrato via playback speed; drums stay in time with notes, also after pause. (pitch)

### 3. See the result

1. After bar 16 rings out, the result screen appears.
2. See the painting large with text like '28 of 32 notes'.
3. If all 32 were hit, see red-sun.png over the pass.
4. Press Play again to restart.

**Done when:** Result shows 'N of 32 notes' and one Play again button; the sun appears only when N = 32; with 32 hits the painting is whole; doing nothing gives '0 of 32 notes' with no errors and drums playing to the end. (pitch, Q4)

### 4. Open a moment by link

1. Open /?at=12.5&freeze=1: the game stands still at 12.5 s.
2. Open /?auto=1: the song plays itself perfectly.
3. Open /?screen=result&hits=28: the result for 28 hits shows.

**Done when:** Each URL renders the described state deterministically; auto=1 yields 32 of 32 and a complete painting. (pitch)

These links always show Arirang. (FF-41)

## Songs

There are two playable songs and no others. (FF-41)

| Song | Melody source | Arrangement |
|---|---|---|
| Arirang (default) | The traditional Korean folk song, as cited in `src/song.ts` | 60 notes (32 big, 28 small), below under Data |
| Doraji Taryeong (도라지 타령) | The traditional Korean folk song, no composer credited (the article classes it as a sinminyo, a "new folk song" of the early 20th century), as scored in the Korean Wikipedia article [도라지타령, revision 42806622](https://ko.wikipedia.org/w/index.php?title=%EB%8F%84%EB%9D%BC%EC%A7%80%ED%83%80%EB%A0%B9&oldid=42806622) | Original arrangement made for Arirang Pass |

The Doraji Taryeong arrangement takes 16 of the score's 28 bars (bars 1–8, "도라지 도라지 백도라지", and 17–24, "에헤요 …"), 43.2 s. Simplifications:

- Transposed up a whole tone, F to G, onto the six strings. The score's D5 would become E5, which no string has, so it is played on D5.
- The rhythm is the score's (one eighth = 0.3 s); tied notes are one pluck, slurred notes separate plucks, and the score's tempo is not used.
- 52 notes: 32 big, only on beats, and 20 small.

It uses the same drum pattern, drum samples, hit judgement, painting and no-fail rules as Arirang. There is no soundtrack player and no new audio file.

## Data

- Arirang's song data exactly as in the pitch: 16 bars of 9 thirds (0.3 s each), 60 notes (32 big, 28 small), 43.2 s; strings 1–6 = D4 E4 G4 A4 B4 D5. Big notes never overlap and are ≥0.9 s apart. (pitch)
- Drum pattern unchanged: semachi over 9 steps (deong, –, –, deong, –, deok, kung, deok, –), buk and jing per the bar table, two lead-in bars. Deong = kung and deok played together. (pitch)
- Images in assets/images/: mountain-pass.png (landscape on plain white, no sun, no text; laid on the paper so white disappears) and red-sun.png (square, transparent, shown only with 32 hits). (pitch)
- Strings in assets/audio/: string-d4/e4/g4/a4/b4/d5.ogg, 3 s each, at 293.66, 329.63, 392, 440, 493.88, 587.33 Hz, no vibrato in file; each has a .wav master for the tuning test. (pitch)
- Drums in assets/audio/: kung.ogg 0.8 s (142→92 Hz), deok.ogg 0.3 s, buk.ogg 1.2 s (104→66 Hz), jing.ogg 6 s (147 Hz). (pitch)
- Pure, unit-tested functions without browser code: song data, drum pattern, note timing, hit judgement, painting progress, grid split of the 32 parts. A test checks each string's .wav master is within 5 cents after playback-speed correction. (pitch, Q3, Q4)

## Look and feel

Korean ink painting look: celadon-grey paper, ink-black strings and notes, deep indigo for the played string, red sun the only other color. Strings, bridges, notes and keys are drawn on the canvas; painting and sun come from image files. No particles, glow, shake or moving background. (pitch)

## Technology

- TypeScript + Vite static site, 2D canvas for the game, HTML for buttons/title/result, Web Audio API playing pre-made .ogg files, PNG images; no server (pitch)
- Tests run with `npm test`

## Quality bar

- Strings, notes and keys are never covered; the painting area is beside the strings in wide windows and above them in narrow ones and never overlaps. (pitch)
- Layouts verified at 1280×720 and 390×844; smooth on an ordinary laptop without a GPU. (pitch)
- Strings stay about 9 dB louder than the drums; timing follows the audio clock; each string within 5 cents after correction. (pitch)
- Keyboard-only and sound-off playable; big/small notes differ in size; reduced motion gives smaller swings and parts revealed without animation. (pitch)

## Not in v1

- Songs other than Arirang and Doraji Taryeong, a soundtrack player, other instruments, difficulty levels, song editor, recording, sharing, leaderboards, lyrics, multiplayer, mobile app. (pitch)
- Server, accounts, saved data, WebGL, sound built from tones in code (replaces Karplus-Strong and code drums). (pitch)
- Lives, combos, speed-ups, flashing messages, latency calibration screen, retry of failed file loads. (pitch, Q2, Q5)

## Assumptions

- Audio is unlocked by the first pluck or Play; the start screen shows 'Sound will turn on when you press Play'. (Q1)
- Hit judging subtracts AudioContext.outputLatency (baseLatency fallback); no calibration screen. (Q2)
- In narrow windows the painting sits above the strings at about 30% of window height; never overlaps them. (Q3)
- Result screen offers only the painting, the score and Play again. (Q4)
- If any image or sound file fails to load, Play stays blocked with a short message and no retry. (Q2, Q5)
- mountain-pass.png is split into 32 pieces by a fixed grid (e.g. 8×4), numbered in song order (far mountains first, traveler last); hit n reveals piece n, so missed notes leave gaps in place. Grid cells are masked with a brush-shaped edge in code. (Q1)
- The game loads the compressed .ogg files; the .wav masters are only used by the tuning test and are not shipped. (Q3, Q4)
- Vibrato and tuning corrections use playbackRate on the string samples; vibrato is about 4.7 Hz on notes of length 5+, starting after a moment. (pitch)
- A pluck with no note due plays the string at low gain and cuts it off after a short fade. (pitch)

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
| Q1 | How should the 32 brush-shaped parts of mountain-pass.png be made? | Split one image into 32 pieces by a fixed grid |
| Q2 | What should happen if an image or sound file fails to load? | Block Play until all files load |
| Q3 | Which audio format should be shipped, given .wav masters are tested for tuning? | You decide (see the assumptions) |
| Q4 | Which audio format should the game load, given the .wav masters used for tuning tests? | You decide (see the assumptions) |
| Q5 | If an image or sound file fails to load, what should happen? | Block Play until all files load, no retry |
