# Feature Specification: Play the drum .ogg files on the audio clock: lead-in, song and resume bar

**Feature Branch**: `flow-factory/ff-27-play-the-drum-ogg-files-on-the-audio-clo-0db5`

**Work Item**: FF-27 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "docs/spec.md says: hear two bars of drums alone, drums stay in time after pause, one drum bar on resume, deong = kung and deok together, strings about 9 dB louder. src/drums.ts has pure hits and src/audio.ts decodes the drum files but drops the buffers; play.ts never schedules a drum."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play the drum .ogg files on the audio clock: lead-in, song and resume bar (Priority: P1)

A player who presses Play needs to hear two bars of drums alone and then drums in time with the notes, with one drum bar after Resume, so the song feels like Arirang with drums.

**Why this priority**: The loaded kung/deok/buk/jing files are never played, so the first main flow (play the song) has no drums. Milestone 5 is this wiring.

**Independent Test**: npm test; then npm run dev, press Play and hear two drum bars before the first note, pause and hear silence.

**Acceptance Scenarios**:

1. Given drums.ts, drumsBetween(0, 5400) returns only hits in [0, 5400), beginning at 0; drumsBetween(5400, 8100) returns drumHits(2), with absolute times beginning at 5400. A hit exactly at toMs is excluded.
2. Expanding a janggu deong yields exactly kung and deok at the same timeMs; kung, deok, buk and jing each yield exactly one matching sound.
3. With fake AudioContext and fetch, after successful loadAssets(), scheduleDrums starts one buffer source per expanded sound at startSeconds + timeMs/1000 using the matching decoded .ogg buffer. Drum gain is 0.7 / 10^(9/20) within numerical tolerance; normal string gain remains 0.7.
4. Pressing Play after successful loading schedules two 2700 ms lead-in bars followed by drums through the entire 43.2-second song, using the existing pattern and one shared audio-clock origin for drums and song position. No song drums are scheduled beyond the run boundary.
5. Pause cancels every not-yet-played drum source. Resume schedules exactly one 2700 ms bar using bar 0's pattern, then the remaining run drums from the paused position with correct offsets and no duplicate boundary hits. Cover pauses both during the lead-in and during the song.
6. Song position and drum timing remain aligned across repeated pause/resume cycles, including when a frame arrives late across the resume-bar boundary. Disposal and restart cancel outstanding scheduled drums so old runs cannot sound during a later run.
7. Without a running audio clock, drum scheduling creates no sources and throws no exception; an otherwise permitted run can continue silently. A failed drum fetch or decode makes loadAssets() return false, and the existing loading gate keeps Play disabled with its failure message and no retry; do not turn asset failure into successful silent Play.
8. Automated tests in src/drums.test.ts, src/audio.test.ts and src/play.test.ts cover the applicable cases above; existing loading-gate tests remain passing, and npm test exits with code 0.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Hear two bars of drums alone (jing on step 1), played from the drum files." ([docs/spec.md § 2. Play the song](../../docs/spec.md#2-play-the-song))
- **FR-002**: "Strings stay about 9 dB louder than the drums; timing follows the audio clock" ([docs/spec.md § Quality bar](../../docs/spec.md#quality-bar))

### Code Evidence

- [`src/audio.ts:97-105`](../../src/audio.ts#L97-L105) at `2e6f80b`: drum buffers decoded then dropped
- [`src/sounds.ts:25-26`](../../src/sounds.ts#L25-L26) at `2e6f80b`: nothing plays them yet
- [`src/drums.ts:43-56`](../../src/drums.ts#L43-L56) at `2e6f80b`: pure hits exist, no schedule
- [`src/play.ts:136-149`](../../src/play.ts#L136-L149) at `2e6f80b`: pause/resume never touch drums
- [`src/play.ts:172-184`](../../src/play.ts#L172-L184) at `2e6f80b`: update loop plucks strings only

## Assumptions

- The resume bar repeats bar 0's pattern.
- Drums for the whole run are scheduled at run start by the audio clock and cancelled and rebuilt on pause/resume.
- Drum gain is 0.7/10^(9/20); string gain unchanged.
- With no audio clock (silent play) nothing is scheduled.
- Out of scope: assets/
- Out of scope: result screen
- Out of scope: painting
- Out of scope: URL parameters

---

*Rendered by Flow Factory from FF-27 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
