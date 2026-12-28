# Feature Specification: Pause state with one-bar drum resume in the game state machine

**Feature Branch**: `flow-factory/ff-9-pause-state-with-one-bar-drum-resume-in-1576`

**Work Item**: FF-9 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Game state is 'start'|'playing'; no pause, no Escape handler, no pause button, no resume bar."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pause state with one-bar drum resume in the game state machine (Priority: P2)

As a player I want to pause with Escape or a button and resume after one bar of drums, so that I can re-find the beat.

**Why this priority**: Documented milestone 3 feature missing: game.ts only knows start and playing.

**Independent Test**: npm test (game.test.ts transitions); manual Escape in browser

**Acceptance Scenarios**:

1. Given a playing game, pause(game, 5000) returns a paused game with songMs 5000, preserving its audio availability flag.
2. Calling pause on a start or already-paused game returns the same object unchanged.
3. Given a paused game at songMs 5000, resume(game) enters resuming with resumeBarMs 2700 and preserves songMs and audio availability.
4. Define tick's time argument as elapsed milliseconds. Ticking a paused game does not advance songMs; while resuming, ticks consume the 2700 ms countdown without advancing songMs. After exactly 2700 ms in total, the game is playing at songMs 5000. Test both a single tick and multiple smaller ticks.
5. Calling resume while already resuming returns the same object without resetting the remaining countdown; calling it in start or playing is also a no-op.
6. On the playing page, Escape or the visible pause button pauses the game and sets body.dataset.state to paused and the button label to Resume. Repeated keydown events must not immediately toggle it back.
7. On the paused page, either Escape or the Resume button starts the countdown and sets body.dataset.state to resuming. The page automatically returns to playing after one bar without another gesture, restoring the Pause label; repeated resume activation does not restart the countdown.
8. Pause retains the current song position, and resume continues from that position rather than restarting or skipping the paused interval. Keep the countdown integrated with the play controller so it does not depend on drum sound being implemented.
9. The pause control is hidden on the start screen and does not cover strings, notes, or keys. Add automated controller/page tests for both keyboard and button paths and the automatic return to playing; preserve silent-play behavior when audio is unavailable.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Press Escape or the pause button to pause; on resume hear one bar of drums first." ([docs/spec.md § 2. Play the song](../../docs/spec.md#2-play-the-song))

### Code Evidence

- [`src/game.ts:3-14`](../../src/game.ts#L3-L14) at `3721090`: only start and playing
- [`src/main.ts:1-20`](../../src/main.ts#L1-L20) at `3721090`: no Escape handler

### Screens (judged on screenshots of the running app)

- **Playing, paused**: Small ink-style 'Pause' button near the strings that reads 'Resume' while paused; strings and keys stay visible and uncovered.

## Assumptions

- Adds pure transitions, a visible pause button and Escape handler on the existing page; drum audio of the resume bar is wired when drums exist.
- Out of scope: Drum sound
- Out of scope: Falling notes

---

*Rendered by Flow Factory from FF-9 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
