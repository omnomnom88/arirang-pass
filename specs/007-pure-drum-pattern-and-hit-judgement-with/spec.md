# Feature Specification: Pure drum pattern and hit judgement with latency offset

**Feature Branch**: `flow-factory/ff-7-pure-drum-pattern-and-hit-judgement-with-eb16`

**Work Item**: FF-7 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Spec Data requires pure tested functions for drum pattern and hit judgement; src/song.ts has only song data. No drum pattern, judgement or latency subtraction exists."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pure drum pattern and hit judgement with latency offset (Priority: P1)

As a player I need fair Great/Good/miss judging and in-time drums, so that the song can be scored on the audio clock.

**Why this priority**: Playing the song (milestone 3) cannot judge a hit or schedule drums without these pure functions; Play currently only relabels.

**Independent Test**: npm test (new judge.test.ts and drums.test.ts pass)

**Acceptance Scenarios**:

1. In src/judge.ts, judge(pressMs, noteMs, latencyMs) uses abs((pressMs - latencyMs) - noteMs), returning 'great' at differences ≤90 ms, 'good' at differences >90 and ≤220 ms, and 'miss' otherwise. Unit tests cover early and late presses at 90, 91, 220 and 221 ms with zero latency.
2. Latency tests verify judge(1000, 1050, 50) returns 'good', judge(1150, 1000, 150) returns 'great', and judge(850, 1000, 150) returns 'miss'.
3. In src/drums.ts, drumHits(barIndex) returns timestamped events for one zero-based bar, using 300 ms steps and 2700 ms bars. Each bar has janggu deong on steps 1 and 4, deok on steps 6 and 8, kung on step 7, buk on steps 1 and 7, and jing on step 1; simultaneous instruments remain separate events. Tests check the full event list for bar 0 and its 2700 ms translation for bar 1.
4. leadInDrumHits() returns exactly the events for two consecutive bars starting at 0, occupying [0, 5400) ms. Tests compare against the two bar event lists, verify every timestamp is a multiple of 300, and exclude any event at or after 5400 ms; the final hit need not occur at 5400 ms.
5. A pure nearestNote helper returns the nearest eligible note within an inclusive 220 ms of the latency-corrected press, or undefined if none exists. Its API documents candidate eligibility and deterministic tie handling; tests cover empty candidates, a nearest choice, both 220 ms boundaries, a 221 ms miss, and latency subtraction. Candidate filtering must allow callers to exclude small notes, already-hit notes and notes on other strings without adding game state to these helpers.
6. In src/audio.ts, readLatencyMs(context) returns outputLatency * 1000 when finite and positive; otherwise baseLatency * 1000 when finite and positive; otherwise 0. Vitest covers precedence, fallback, absent properties, zero, negative values, NaN and Infinity.
7. Judgement and drum helpers are deterministic and browser-independent, with unit tests in src/judge.test.ts and src/drums.test.ts. This item adds no sound scheduling or UI changes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Pure, unit-tested functions without browser code: song data, drum pattern, note timing, hit judgement, painting progress." ([docs/spec.md § Data](../../docs/spec.md#data))
- **FR-002**: "a fixed input/output latency offset is read from AudioContext.outputLatency (baseLatency fallback) and subtracted when judging hits." ([docs/spec.md § Assumptions](../../docs/spec.md#assumptions))

### Code Evidence

- [`src/song.ts:1-124`](../../src/song.ts#L1-L124) at `3721090`: only song data and constants; no drum or judgement code
- [`src/audio.ts:57-91`](../../src/audio.ts#L57-L91) at `3721090`: no outputLatency/baseLatency

## Assumptions

- Bar table for buk/jing is not given in the docs: jing on step 1 of every bar, buk on steps 1 and 7, janggu per the semachi pattern.
- Judging uses absolute time difference, boundaries inclusive.
- Out of scope: Scheduling sounds
- Out of scope: UI

---

*Rendered by Flow Factory from FF-7 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
