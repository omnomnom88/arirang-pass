# Feature Specification: Correct spec 016: the WAV parser mixes stereo down instead of rejecting it

**Feature Branch**: `flow-factory/ff-40-correct-spec-016-the-wav-parser-mixes-st-22ab`

**Work Item**: FF-40 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by omnomnom88 · docs

**Input**: Proposed by the Flow Factory Planner: "Spec line 44 says stereo is rejected, but src/test-helpers/wav.ts accepts stereo on purpose because the masters are stereo."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Correct spec 016: the WAV parser mixes stereo down instead of rejecting it (Priority: P3)

A maintainer reading spec 016 wants it to match the parser, which accepts the stereo masters.

**Why this priority**: Stale doc line only; the code is deliberate.

**Independent Test**: Read the spec line; npm test still passes.

**Acceptance Scenarios**:

1. **Given** the spec, **When** read, **Then** the Assumptions line 44 says stereo 16-bit PCM is mixed down to mono and not rejected.
2. **Given** a non-RIFF/WAVE buffer, **When** parsed, **Then** the error message still contains 'not a WAV file' and the spec still says so.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Mono 16-bit PCM is assumed; stereo is rejected with an error." ([specs/016-test-that-each-string-wav-master-is-with/spec.md § Assumptions](../../specs/016-test-that-each-string-wav-master-is-with/spec.md#assumptions))

### Code Evidence

- [`src/test-helpers/wav.ts:16-33`](../../src/test-helpers/wav.ts#L16-L33) at `feff761`: throws 'not a WAV file' for non-WAV; stereo accepted

## Assumptions

- The code is right and the doc is stale.

---

*Rendered by Flow Factory from FF-40 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
