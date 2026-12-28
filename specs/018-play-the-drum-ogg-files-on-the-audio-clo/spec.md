# Feature Specification: Play the drum .ogg files on the audio clock: lead-in, song, pause and resume bar

**Feature Branch**: `flow-factory/ff-28-play-the-drum-ogg-files-on-the-audio-clo-2da2`

**Work Item**: FF-28 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "DRUM_SOUND_URLS are fetched and decoded in audio.ts but the buffers are discarded, and drums.ts only has drumHits(bar) and leadInDrumHits(). play.ts never sounds drums; pause and resume do not touch them."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play the drum .ogg files on the audio clock: lead-in, song, pause and resume bar (Priority: P1)

A player who presses Play wants to hear two drum lead-in bars and then the drums in time with the song, so that the notes have a beat to be plucked against.

**Why this priority**: Milestone 5 goal; the four drum files are loaded before Play but nothing plays them, so the song is silent apart from the player's own strings.

**Independent Test**: npm test (drums.test.ts, audio.test.ts, play.test.ts with fake AudioContext)

**Acceptance Scenarios**:

1. **Given** drums.ts, **When** drumsBetween(0, 5400) is called, **Then** it returns only hits with timeMs in [0, 5400) starting at 0, equal to leadInDrumHits(); drumsBetween(5400, 8100) returns drumHits(2) with timeMs of bar 2 (5400 to 8100); drumsBetween(0, RUN_MS) has no hit at 48600 or later.
2. **Given** a janggu 'deong' hit, **When** it is expanded into sounds, **Then** it yields exactly 'kung' and 'deok' at the same timeMs; kung, deok, buk and jing each yield exactly one matching sound.
3. **Given** a fake fetch and AudioContext, **When** loadAssets() resolves, **Then** Audio.scheduleDrums([{sound:'kung', atMs:1000}]) creates one buffer source with the decoded kung.ogg buffer started at 1.0 s on the context clock through a gain of 0.7 / 10^(9/20) (about 0.248, strings about 9 dB louder than drums); with the context not running (clockMs() null) nothing is scheduled.
4. **Given** drums scheduled and not yet played, **When** Audio.cancelDrums() is called, **Then** stop() is called on every scheduled source that has not ended and none remain; calling it with nothing scheduled does nothing and does not throw.
5. **Given** Play pressed with sound on, **When** the run starts, **Then** lead-in and song drums are scheduled at run start plus each hit's timeMs; when Pause is pressed, then cancelDrums() is called; when Resume is pressed, then exactly one bar of drums (drumHits(0) shifted to now, 2700 ms long) is scheduled and the song's remaining drums follow after that bar.
6. **Given** sound could not start (game.audio false) or the song ends, **When** Play runs or the run stops, **Then** no drums are scheduled and any pending drums are cancelled; tests added in drums.test.ts, audio.test.ts and play.test.ts cover these.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "on resume hear one bar of drums first." ([docs/spec.md § 2. Play the song](../../docs/spec.md#2-play-the-song))

### Code Evidence

- [`src/sounds.ts:25-26`](../../src/sounds.ts#L25-L26) at `2e6f80b`: The drum files. They are loaded before Play; nothing plays them yet.
- [`src/audio.ts:97-105`](../../src/audio.ts#L97-L105) at `2e6f80b`: drum buffers decoded then dropped
- [`src/drums.ts:43-56`](../../src/drums.ts#L43-L56) at `2e6f80b`: pattern exists, no timeline or deong expansion
- [`src/play.ts:136-148`](../../src/play.ts#L136-L148) at `2e6f80b`: pause/resume do not handle drums

## Assumptions

- Drum gain is 0.7 / 10^(9/20) with strings unchanged at 0.7.
- All drums for the run are scheduled up front at run start and cancelled on pause; after resume the remaining song drums keep their original positions, shifted by the resume bar.
- Drum buffers are kept in audio.ts after loadAssets; no separate loader is added.
- Out of scope: assets/
- Out of scope: painting images
- Out of scope: result screen
- Out of scope: URL parameters

---

*Rendered by Flow Factory from FF-28 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
