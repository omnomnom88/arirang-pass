# Feature Specification: Vibrato on notes of length 5+ and muted plucks cut short

**Feature Branch**: `flow-factory/ff-17-vibrato-on-notes-of-length-5-and-muted-p-8f25`

**Work Item**: FF-17 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "The spec says a pluck with no note due plays quietly and is cut short, and long notes (length 5+) get vibrato via playback speed at about 4.7 Hz starting after a moment. Today audio.pluck only lowers the gain for muted plucks and lets the full 1.5 s ring; no vibrato code exists and notes have no length."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Vibrato on notes of length 5+ and muted plucks cut short (Priority: P2)

A player wants long notes to sing with vibrato and an unneeded pluck to stop quickly, so the song sounds like a gayageum and a stray press is clearly not a note.

**Why this priority**: Milestone 3 promises ornaments and muted unneeded plucks; the muted pluck is only quiet (not cut short) and no vibrato exists.

**Independent Test**: npm test (new tests in src/song.test.ts and src/audio.test.ts with a fake AudioContext)

**Acceptance Scenarios**:

1. Export a pure noteLengthThirds(i) derived from NOTES using the next note's time, or songDurationSeconds() * 1000 for the final note, divided by THIRD_MS. Unit tests cover the first note returning 5, a two-thirds interval returning 2, and the final note's duration.
2. For an unmuted Audio.pluck with vibrato: true, fake AudioContext tests record exactly one 4.7 Hz oscillator, starting 0.25 seconds after the source starts and modulating source.playbackRate through a gain with depth approximately 0.006 times the base playback rate.
3. Plucks without vibrato or with vibrato: false create no modulator; muted plucks create no modulator even if vibrato: true is supplied.
4. Gameplay passes vibrato: noteLengthThirds(i) >= 5 for both hit big notes and eligible automatic ornaments. Play tests verify the options against the corresponding song-note lengths on both paths, including a long big-note hit and short notes; missed big notes still do not trigger ornaments.
5. Muted plucks begin at gain 0.15, fade smoothly toward silence before stopping, and stop within 0.3 seconds of source start. Fake AudioContext tests verify gain automation and the stop time; normal plucks retain their existing gain and duration.
6. Each vibrato oscillator stops when its source finishes, and per-pluck source, gain and modulation nodes are disconnected on completion. Fake-context tests verify cleanup.
7. When audio is unavailable, pluck with vibrato: true returns undefined without throwing; existing audio-unlock and silent-play behavior remains unchanged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "long notes (length 5+) get vibrato via playback speed" ([docs/spec.md § 2. Play the song](../../docs/spec.md#2-play-the-song))

### Code Evidence

- [`src/audio.ts:109-118`](../../src/audio.ts#L109-L118) at `aac6fea`: pluck: muted only sets gain; no playbackRate modulation and no early stop
- [`src/song.ts:30-46`](../../src/song.ts#L30-L46) at `aac6fea`: notes carry no length

## Assumptions

- Length is measured in thirds until the next note of any string, since the docs give no other definition.
- Vibrato depth is about 0.6% of playbackRate (roughly 10 cents).
- Existing strings stay as they are; switching to .ogg files is a later milestone.
- Out of scope: drums
- Out of scope: assets/
- Out of scope: result screen
- Out of scope: painting

---

*Rendered by Flow Factory from FF-17 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
