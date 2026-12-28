# Feature Specification: Test that each string .wav master is within 5 cents

**Feature Branch**: `flow-factory/ff-26-test-that-each-string-wav-master-is-with-3143`

**Work Item**: FF-26 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · test

**Input**: Proposed by the Flow Factory Planner: "docs/spec.md lists six string .ogg files, each with a .wav master 'for the tuning test', and a 5-cent accuracy bar. src/synth.test.ts checks only the Karplus-Strong function; no test reads any assets/audio/string-*.wav."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Test that each string .wav master is within 5 cents (Priority: P3)

A maintainer needs a test that reads the six recorded string masters so that the 5-cent pitch promise holds for the files the game plays, not only for the in-code synth.

**Why this priority**: The spec says each string has a .wav master for the tuning test, and the six masters exist only after the open string items merge; a wrong-pitch file would otherwise ship unnoticed.

**Independent Test**: npm test -- src/wav-tuning.test.ts

**Acceptance Scenarios**:

1. **Given** assets/audio/string-d4.wav, e4, g4, a4, b4 and d5, **When** each is parsed as 16-bit PCM WAV and its fundamental is measured, **Then** the result is within 5 cents of 293.66, 329.63, 392, 440, 493.88 and 587.33 Hz respectively.
2. **Given** each of the six .wav files, **When** its header is read, **Then** its duration is 3 s plus or minus 0.05 s.
3. **Given** a buffer that is not a RIFF/WAVE file, **When** the WAV parser is called, **Then** it throws an error whose message contains 'not a WAV file'.
4. **Given** the parser, **When** a generated sine at 440 Hz written as WAV bytes is read back, **Then** the measured pitch is within 1 cent of 440 Hz.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "each has a .wav master for the tuning test" ([docs/spec.md § Data](../../docs/spec.md#data))

### Code Evidence

- [`src/synth.test.ts:7-71`](../../src/synth.test.ts#L7-L71) at `864bb6c`: measureFundamental and the cents helper exist but are only applied to the synth, not to the .wav masters

## Assumptions

- The test measures the first 16384 samples after the attack with the existing autocorrelation approach, moved into a shared test helper.
- The .ogg files are not decoded in tests; the .wav masters stand for them.
- 16-bit PCM is assumed, mono or stereo; stereo is not rejected but mixed down to mono (the mean of both channels), because the masters are stereo.
- Out of scope: assets/
- Out of scope: changing src/synth.ts

---

*Rendered by Flow Factory from FF-26 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
