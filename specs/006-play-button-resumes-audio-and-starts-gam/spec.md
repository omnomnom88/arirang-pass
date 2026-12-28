# Feature Specification: Play button resumes audio and starts game state, silent on audio failure

**Feature Branch**: `flow-factory/ff-6-play-button-resumes-audio-and-starts-gam-ab89`

**Work Item**: FF-6 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Spec: Play resumes the AudioContext and the game plays silently if audio cannot start. The Play button in index.html has no handler and main.ts has no game state."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play button resumes audio and starts game state, silent on audio failure (Priority: P2)

A player wants Play to turn sound on and start the game so that the song begins with audio running, even if the browser blocks audio.

**Why this priority**: Completes the milestone 2 flow; Play is currently a button with no behaviour.

**Independent Test**: npm test for the state function; click Play in the browser and see the state change with no console errors.

**Acceptance Scenarios**:

1. **Given** the start screen, **When** Play is clicked and resume() resolves, **Then** the state changes from 'start' to 'playing' and the note 'Sound will turn on when you press Play' is hidden.
2. **Given** resume() rejects, **When** Play is clicked, **Then** the state is 'playing' with audio flag false and 0 uncaught errors.
3. **Given** the state is 'playing', **When** Play is clicked again, **Then** the state stays 'playing' and resume is called 1 time in total.
4. **Given** the pure state-transition unit tests, **When** start->playing is run with audio ok and with audio failed, **Then** the results are {state:'playing',audio:true} and {state:'playing',audio:false}.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "If audio still cannot start, the game plays silently rather than failing." ([docs/spec.md § Assumptions](../../docs/spec.md#assumptions))

### Code Evidence

- [`index.html:21`](../../index.html#L21) at `a9d047c`: placeholder Play button
- [`src/main.ts:3-8`](../../src/main.ts#L3-L8) at `a9d047c`: comment says Play is a placeholder

### Screens (judged on screenshots of the running app)

- **After Play pressed**: The Play button and sound-note line are hidden or replaced by a playing state; strings remain visible and pluckable.

## Assumptions

- Falling notes and drums arrive in milestone 3; here the state only flips and the play view is minimal.
- Reuses the AudioContext from the synth in FF-3.
- Out of scope: falling notes
- Out of scope: drums
- Out of scope: pause
- Out of scope: result

---

*Rendered by Flow Factory from FF-6 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
