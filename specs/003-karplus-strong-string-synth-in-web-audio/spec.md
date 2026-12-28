# Feature Specification: Karplus-Strong string synth in Web Audio with pitch tests

**Feature Branch**: `flow-factory/ff-3-karplus-strong-string-synth-in-web-audio-a0ef`

**Work Item**: FF-3 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "The spec demands Web Audio Karplus-Strong strings pitched within 5 cents; the repo has no audio code."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Karplus-Strong string synth in Web Audio with pitch tests (Priority: P2)

As a player I want plucked strings to sound like a gayageum, generated in code, so the page needs no audio files.

**Why this priority**: Plucking before Play must make sound; there is no Web Audio code yet.

**Independent Test**: npm test (new src/synth.test.ts)

**Acceptance Scenarios**:

1. **Given** a pure function karplusStrong(freq, sampleRate, seconds), **When** called for each of 293.66, 329.63, 392, 440, 493.88, 587.33 Hz at 44100 Hz, **Then** the measured fundamental (autocorrelation) is within 5 cents of the target.
2. **Given** the same call, **When** the buffer is read, **Then** all samples are finite and within -1..1, and the RMS of the last 10% is below 20% of the RMS of the first 10%.
3. **Given** createAudio() and AudioContext construction throwing (edge case, stubbed), **When** pluck(0) is called, **Then** no exception is thrown and createAudio().available is false.
4. **Given** a stub context, **When** pluck(2) is called, **Then** exactly 1 buffer source start is recorded at the context currentTime, and pluck(2, {muted:true}) uses a gain below 0.3 times the normal gain.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Pitch accurate within 5 cents; drums clearly quieter than strings; timing follows the audio clock." ([docs/spec.md § Quality bar](../../docs/spec.md#quality-bar))

### Code Evidence

- [`src/main.ts:1-8`](../../src/main.ts#L1-L8) at `f3e441c`: no audio code
- [`package.json:9-23`](../../package.json#L9-L23) at `f3e441c`: no audio code in package

## Assumptions

- Frequencies hard-coded in the synth module to avoid waiting for the song data item.
- Not wired to the UI in this item; a later item wires it.
- Out of scope: UI wiring
- Out of scope: drums

---

*Rendered by Flow Factory from FF-3 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
