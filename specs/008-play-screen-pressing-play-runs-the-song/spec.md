# Feature Specification: Play screen: pressing Play runs the song with falling big/small notes on canvas

**Feature Branch**: `flow-factory/ff-8-play-screen-pressing-play-runs-the-song-11ac`

**Work Item**: FF-8 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Play currently only changes text. Implement the song clock, falling canvas notes, and hit/ornament playback using the existing song data and input system. Elapsed time starts after audio startup succeeds or fails; song time is elapsed time minus the 5400 ms lead-in. Use the audio clock when running and a monotonic fallback for silent play. Reuse FF-7's pure hit judgement and latency-offset logic rather than creating a competing implementation. Drums, pause, painting progress, URL states and the result screen remain separate work; any temporary return to start must occur only after the complete 43200 ms song following the lead-in, and must permit another clean Play."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play screen: pressing Play runs the song with falling big/small notes on canvas (Priority: P1)

As a player I want to press Play and watch notes glide down the strings and pluck them as they reach the line, so that I actually play Arirang.

**Why this priority**: Delivery gap: Play only changes a label; the first main flow cannot be completed.

**Independent Test**: npm run dev, press Play, pluck with S D F J K L as notes reach keys; npm test for noteY

**Acceptance Scenarios**:

1. With an injected clock, the first big note on string 1 is absent before elapsed 1800 ms, appears at the top at 1800 ms, and reaches the pluck line at 5400 ms. Both big and small notes from NOTES render on their corresponding strings.
2. The pure noteY(nowMs, noteMs) function uses song-relative milliseconds: it returns undefined before noteMs - 3600, 0 at noteMs - 3600, and 1 at noteMs. Unit tests cover these boundaries.
3. For a fresh run, pressing F within the inclusive 220 ms judged window of a big note on string 3 increments body data-hits from '0' to '1', sounds that note once, swings and darkens the string, and visibly lights its key. Great is inclusive through 90 ms and Good through 220 ms; use FF-7's latency-compensated judgement and test a nonzero offset.
4. Each of the 32 big notes is scoreable at most once. Repeated inputs cannot increment it twice, wrong-string inputs cannot hit it, and missed big notes produce no automatic sound. Tests cover these cases and continued play after misses.
5. Each small note sounds exactly once at its scheduled time only if its precededBy big note was hit. Fake-audio tests cover hit and missed parents and repeated frame updates.
6. An input with no eligible big note calls audio.pluck once with muted: true and does not change the hit count. Keyboard, pointer, and focused-button activation use the same judgement path without an additional unmuted pluck.
7. BIG_RADIUS is greater than SMALL_RADIUS, and rendered big notes are large and dark while small notes are small and pale.
8. Timing follows the running audio clock when sound starts, and advances using a monotonic fallback when audio startup fails, even if an AudioContext exists but is suspended. Deterministic fake-clock tests verify both paths.
9. Playback remains active through the full 5400 ms lead-in plus 43200 ms song, then stops its loop and pending ornament playback. If it temporarily returns to start, Play starts a fresh run with zero hits and no duplicate listeners or stale scheduled notes.
10. At 1280×720 and 390×844, falling notes align with all six strings and the pluck line without obscuring keys or controls or overlapping the painting area. Existing pre-Play string interaction, silent-play behavior, and reduced-motion behavior remain intact.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Pluck the string when a note reaches the line: hit within 0.22 s (Great ≤0.09 s, Good ≤0.22 s)." ([docs/spec.md § 2. Play the song](../../docs/spec.md#2-play-the-song))

### Code Evidence

- [`src/play.ts:6-31`](../../src/play.ts#L6-L31) at `3721090`: Play only hides button and sets text
- [`src/main.ts:1-20`](../../src/main.ts#L1-L20) at `3721090`: no game loop
- [`src/song.ts:124`](../../src/song.ts#L124) at `3721090`: NOTES exist but are unused

### Screens (judged on screenshots of the running app)

- **Playing, mid-song**: Ink-style canvas with six ink-black strings, wooden bridges, keys S D F J K L at the pluck line, large dark big notes and small pale notes gliding down; played string deep indigo; painting area beside strings in wide windows, above at ~30% height in narrow; nothing overlaps.

## Assumptions

- Clock uses AudioContext.currentTime when audio is available, performance.now otherwise (silent play).
- Song ends after bar 16 and returns to the start state (result screen is a later milestone).
- Drums and pause are separate items.
- Out of scope: Result screen
- Out of scope: URL states
- Out of scope: Drums
- Out of scope: Pause

---

*Rendered by Flow Factory from FF-8 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
