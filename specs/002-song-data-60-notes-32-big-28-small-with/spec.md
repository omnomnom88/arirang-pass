# Feature Specification: Song data: 60 notes (32 big, 28 small) with invariant tests

**Feature Branch**: `flow-factory/ff-2-song-data-60-notes-32-big-28-small-with-d6de`

**Work Item**: FF-2 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Extend the pure song-data module with a recognizable six-string arrangement of the traditional Arirang melody, 60 notes and string pitch/key metadata. Replace the proposed Arirang-like composition assumption: use an Arirang arrangement and document its melody reference and arrangement choices in src/song.ts. Times are song-relative, excluding lead-in; each small note references the immediately preceding big note by its index in NOTES. Preserve existing timing exports; audio and UI remain out of scope."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Song data: 60 notes (32 big, 28 small) with invariant tests (Priority: P2)

As a player I need the full Arirang note list to exist as pure data so later milestones can play and score it.

**Why this priority**: Every later milestone needs this data; the start milestone also names the string pitches.

**Independent Test**: npm test (src/song.test.ts new invariant tests pass)

**Acceptance Scenarios**:

1. NOTES contains exactly 60 notes: 32 with size 'big' and 28 with size 'small', verified by unit tests.
2. Consecutive big notes in chronological order are at least 900 ms apart, verified by unit tests.
3. Every note has an integer string in 1..6 and an integer timeMs divisible by 300 with 0 <= timeMs < 43200; NOTES is chronologically sorted, verified by unit tests.
4. STRING_PITCHES maps strings 1..6 respectively to names D4, E4, G4, A4, B4, D5; frequencies 293.66, 329.63, 392, 440, 493.88, 587.33 Hz; and keys S, D, F, J, K, L, verified by unit tests.
5. For every small note, precededBy is a valid NOTES index identifying the latest big note strictly earlier in time, with no intervening big note at or before that small note's time; tests cover all 28 small notes.
6. Document the Arirang melody reference and arrangement choices in src/song.ts, and include a reference-based pitch-and-timing regression test for the recognizable opening phrase.
7. Existing timing exports and the 43.2-second duration test remain passing; song data remains free of browser dependencies.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "16 bars of 9 thirds (0.3 s each), 60 notes (32 big, 28 small), 43.2 s; strings 1–6 = D4 E4 G4 A4 B4 D5." ([docs/spec.md § Data](../../docs/spec.md#data))

### Code Evidence

- [`src/song.ts:1-9`](../../src/song.ts#L1-L9) at `f3e441c`: only timing constants and songDurationSeconds

## Assumptions

- The Builder composes an Arirang-like melody fitting the counts and spacing; times are song-relative (lead-in not included).
- Each small note stores the index of the big note preceding it.
- Out of scope: audio
- Out of scope: UI

---

*Rendered by Flow Factory from FF-2 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
