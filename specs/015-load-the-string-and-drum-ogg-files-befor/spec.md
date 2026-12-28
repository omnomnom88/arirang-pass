# Feature Specification: Load the string and drum .ogg files before Play; pluck the recorded strings

**Feature Branch**: `flow-factory/ff-25-load-the-string-and-drum-ogg-files-befor-66b3`

**Work Item**: FF-25 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Replace synthesized string playback with the six recorded .ogg samples and load all ten string/drum files before enabling Play. Begin loading on page load using the same AudioContext used for playback; resume it only from a user gesture. Apply each string's target-frequency/file-frequency correction to playbackRate now (unity for a sample at its target pitch), rather than merely computing an unused correction field; measuring the .wav masters remains out of scope. Failed fetches or decodes must leave Play blocked with the specified short message and no retry. Plucks before their buffer is ready must be safe and must not fall back to synthesis or queue delayed notes. Drum playback and image loading remain separate work."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Load the string and drum .ogg files before Play; pluck the recorded strings (Priority: P1)

A first-time player needs Play to unlock only after all sound files have loaded, and needs each pluck to sound the recorded gayageum string, so the instrument sounds real and never starts half-loaded.

**Why this priority**: Milestone 4 begins here: the strings are still synthesized in code and Play is never gated on loading, which the spec's start-screen flow requires.

**Independent Test**: Run npm test; then open the page with network throttled and check Play is disabled until the files load.

**Acceptance Scenarios**:

1. Given a fake fetch and AudioContext, when loadAssets() runs, it fetches and decodes exactly assets/audio/string-d4.ogg, assets/audio/string-e4.ogg, assets/audio/string-g4.ogg, assets/audio/string-a4.ogg, assets/audio/string-b4.ogg, assets/audio/string-d5.ogg, assets/audio/kung.ogg, assets/audio/deok.ogg, assets/audio/buk.ogg and assets/audio/jing.ogg once each on the successful path; .wav masters are not fetched.
2. Play has the disabled attribute in the initial HTML and remains disabled while loading; it becomes enabled only after all ten files decode successfully. Loading begins on page load without calling AudioContext.resume(); user gestures retain responsibility for unlocking sound.
3. For an HTTP 404, a rejected fetch, or a rejected decodeAudioData call, test that Play remains disabled and the status reads 'Some sounds failed to load. Reload the page to try again.' All ten files are attempted once, no retry occurs, and failures produce no unhandled rejection.
4. Given loaded buffers, plucking string index 2 starts a buffer source using the string-g4 buffer without calling karplusStrong. A muted pluck fades and stops after 0.25 seconds; a vibrato pluck modulates playbackRate while a muted pluck does not.
5. Unit tests verify source.playbackRate.value equals target frequency divided by file frequency when a pluck starts, including both unity and a non-unity correction. Vibrato is centered on that corrected rate.
6. Plucking before a string buffer is ready, or after its load fails, does not throw, synthesize a replacement, or queue a note to sound once loading completes. Plucks cannot clear the load-failure message or enable Play.
7. Existing user-gesture audio unlocking, silent play when resume fails after successful asset loading, muted-pluck behavior and long-note vibrato remain covered by passing tests.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Play is enabled only after all files loaded and starts the song with audio running." ([docs/spec.md § 1. Start and try the strings](../../docs/spec.md#1-start-and-try-the-strings))
- **FR-002**: "If any image or sound file fails to load, Play stays blocked with a short message and no retry." ([docs/spec.md § Assumptions](../../docs/spec.md#assumptions))

### Code Evidence

- [`src/audio.ts:76-89`](../../src/audio.ts#L76-L89) at `592a30d`: strings synthesized with karplusStrong, no file loading
- [`index.html:24-25`](../../index.html#L24-L25) at `592a30d`: Play button is enabled from the start
- [`src/main.ts:12-17`](../../src/main.ts#L12-L17) at `592a30d`: no loader before setUpPlay

### Screens (judged on screenshots of the running app)

- **Start screen while files load**: Six keyed strings and a visibly disabled Play button with the status line 'Loading sounds…' in the existing ink-painting style; after loading, Play is enabled and the status line shows the existing 'Sound will turn on when you press Play'.
- **Start screen after a failed load**: Play stays disabled with the line 'Some sounds failed to load. Reload the page to try again.'

### Artwork (image files these screens show)

- `assets/audio/string-d4.ogg` (made by FF-19): Plays when the D4 string (key S) is plucked.
- `assets/audio/string-e4.ogg` (made by FF-20): Plays when the E4 string (key D) is plucked.
- `assets/audio/string-g4.ogg` (made by FF-21): Plays when the G4 string (key F) is plucked.
- `assets/audio/string-a4.ogg` (made by FF-22): Plays when the A4 string (key J) is plucked.
- `assets/audio/string-b4.ogg` (made by FF-23): Plays when the B4 string (key K) is plucked.
- `assets/audio/string-d5.ogg` (made by FF-24): Plays when the D5 string (key L) is plucked.

## Assumptions

- The drum files are loaded and decoded here only to gate Play; playing the drums is a separate item.
- Each string file is played at playbackRate 1 until the tuning test lands; only the correction field is computed.
- Loading starts on page load; decoding uses a suspended AudioContext, which is allowed before a gesture.
- Out of scope: Scheduling or playing the drums
- Out of scope: The .wav tuning test
- Out of scope: Images and the result screen
- Out of scope: assets/manifest.yaml

---

*Rendered by Flow Factory from FF-25 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
