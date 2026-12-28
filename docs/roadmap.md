# Roadmap

The milestones of omnomnom88/arirang-pass, planned from [the spec](spec.md) in Flow Factory's kickoff. They're built in order, and the line stops after each one so you can try it before the next starts.

Only the next milestones are detailed; later ones stay sketches until the one before is reviewed, so the plan changes as you go. This file is the plan at the start: the flow's page on the Flow Factory dashboard shows the current one.

## 1. Skeleton

Run `npm run dev` to see an Arirang Pass page, and `npm test` passes in CI.

- Set up TypeScript + Vite project with package.json, tsconfig, index.html and a canvas/HTML shell
- Add Vitest with `npm test` and one passing unit test
- Add a build script and make tests runnable in CI
- Render the title 아리랑 · Arirang on a page with a placeholder Play button

## 2. Start and try the strings

Open the page, see six labelled strings and Play, and pluck strings with keys S D F J K L, click or tap to hear them.

Delivers: Start and try the strings ([mockup](mockups/f1-start-and-try-the-strings.html)).

- Pure song data module (60 notes, 32 big, 28 small, 43.2 s) with unit tests for invariants
- Karplus-Strong string synth in Web Audio with pitch tests for D4 E4 G4 A4 B4 D5
- Canvas start screen drawing six strings, bridges, key labels and swing
- Key, click and touch input that unlocks audio and plucks, plus the 'Sound will turn on when you press Play' line
- Play button that resumes AudioContext and starts the game state, playing silently if audio fails

## 3. Play the song

Play the full song with drums, falling notes, hits, misses, small-note ornaments and pause.

Delivers: Play the song ([mockup](mockups/f2-play-the-song.html)).

*A sketch: planned once milestone 2 is done.*

## 4. Result and painting

Finish the song and see the ink painting, 'N of 32 notes', a red sun at 32, and Play again.

Delivers: See the result ([mockup](mockups/f3-see-the-result.html)).

*A sketch: planned once milestone 3 is done.*

## 5. Moments by link

Open URLs such as /?at=12.5&freeze=1, /?auto=1 and /?screen=result&hits=28 to see deterministic states, with layouts checked at 1280×720 and 390×844 and reduced-motion honored.

Delivers: Open a moment by link ([mockup](mockups/f4-open-a-moment-by-link.html)).

*A sketch: planned once milestone 4 is done.*
