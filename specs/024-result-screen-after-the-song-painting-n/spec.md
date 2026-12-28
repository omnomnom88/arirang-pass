# Feature Specification: Result screen after the song: painting, 'N of 32 notes', Play again

**Feature Branch**: `flow-factory/ff-36-result-screen-after-the-song-painting-n-e5b1`

**Work Item**: FF-36 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Docs: result shows 'N of 32 notes' and one Play again button. Code: play.ts update() calls showStart() at song end; index.html has no result section."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Result screen after the song: painting, 'N of 32 notes', Play again (Priority: P1)

A player who finishes the 43.2 s song needs to see their painting large with their score and one Play again button, so that the first main flow ends with a result instead of a silent return to the start.

**Why this priority**: The first main flow has no ending: at song end the page just shows Play and 'The song is over' text, with no score or painting result.

**Independent Test**: npm test; in the browser stay silent through the song and see '0 of 32 notes' with Play again.

**Acceptance Scenarios**:

1. **Given** a run where 28 notes were hit, **When** the song reaches its end, **Then** the page shows a result section whose score text is exactly '28 of 32 notes', and the instrument strings and Play button are hidden.
2. **Given** a run with no plucks at all, **When** the song ends, **Then** the result text is '0 of 32 notes' and no error is thrown.
3. **Given** the result is shown, **When** the Play again button is clicked, **Then** the result is hidden, body.dataset.state is 'playing', body.dataset.hits is '0', the painting progress is reset, and the same fresh-run flow as Play begins.
4. **Given** the result is shown, **When** its buttons are counted, **Then** the result section contains exactly 1 button and its text is 'Play again'.
5. **Given** a run that is paused before its end, **When** 1 second passes, **Then** the result section stays hidden and body.dataset.state is 'paused'.
6. **Given** the tests, **When** npm test runs, **Then** new unit tests in src/play.test.ts using fake Frames cover the five scenarios above and pass.
7. Given a completed run, the result painting is drawn with drawPainting using that run's final hit set, preserving the positions of missed pieces; test a nonconsecutive hit set, zero hits, and all 32 hits, with all 32 producing the complete mountain-pass painting.
8. At 1280×720 and 390×844, the result presents the painting large, the score, and Play again, following docs/mockups/f3-see-the-result.html; the previous painting panel, instrument, pause controls, and gameplay instructions are hidden, and the result has no overlap or horizontal overflow. Verify rendering integration with automated tests or preview checks.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Result shows 'N of 32 notes' and one Play again button;" ([docs/spec.md § 3. See the result](../../docs/spec.md#3-see-the-result))

### Code Evidence

- [`src/play.ts:210-216`](../../src/play.ts#L210-L216) at `1781a65`: song end calls showStart(); no result
- [`index.html:16-28`](../../index.html#L16-L28) at `1781a65`: no result section
- [`src/main.ts:19-23`](../../src/main.ts#L19-L23) at `1781a65`: paint(hit) draws the painting from a hit set

### Screens (judged on screenshots of the running app)

- **Result after the song**: The instrument and Play area are hidden; a large ink painting (the mountain pass with the hit strokes revealed, in the same celadon-grey/ink styling, wider than the in-play painting) with the text 'N of 32 notes' below, and one Play again button styled like the Play button.
- **Result with zero hits**: Same layout with '0 of 32 notes' and an empty pass outline.

## Assumptions

- Result uses a second canvas inside a new #result section, drawn by drawPainting with the final hit set.
- Play again re-runs the same start flow as Play.
- The red sun is not part of this item: red-sun.png does not exist and its earlier request FF-31 was rejected; it is missing and waits for a person.
- Out of scope: red-sun image
- Out of scope: URL query states
- Out of scope: assets/

---

*Rendered by Flow Factory from FF-36 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
