# Feature Specification: Start screen with six labelled strings, swing and sound note

**Feature Branch**: `flow-factory/ff-4-start-screen-with-six-labelled-strings-s-a028`

**Work Item**: FF-4 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Start screen lacks strings, bridges, key labels, swing, and the 'Sound will turn on when you press Play' line."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start screen with six labelled strings, swing and sound note (Priority: P1)

As a first-time player I want to see six strings labelled S D F J K L and swing them with keys, clicks or taps before pressing Play.

**Why this priority**: The page today has only a title and an inert Play button, so the first flow cannot be started.

**Independent Test**: npm test plus npm run dev and press S D F J K L

**Acceptance Scenarios**:

1. **Given** the page loads, **When** inspected, **Then** there are 6 string buttons in order with key labels 'S','D','F','J','K','L', each with a bridge element, and exactly 1 Play button.
2. **Given** the page loads, **When** read, **Then** the text 'Sound will turn on when you press Play' is visible.
3. **Given** a string, **When** 's' or 'S' is pressed or the string gets pointerdown, **Then** it has classes 'on' and 'swing' for 450 ms and its key background is #2a3a78.
4. **Given** a held key (event.repeat true) or key 'x' (edge case), **When** pressed, **Then** 0 strings have class 'swing'.
5. **Given** prefers-reduced-motion: reduce, **When** a string is plucked, **Then** computed animation-name of its line is 'none' and it has class 'on'.
6. **Given** 390×844 and 1280×720 viewports, **When** laid out, **Then** the painting box bottom is <= the strings box top at 390 wide (painting height about 30% of 844), and painting right edge <= strings left edge at 1280 wide.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Start screen shows title, 6 labelled strings and one Play button" ([docs/spec.md § 1. Start and try the strings](../../docs/spec.md#1-start-and-try-the-strings))
- **FR-002**: "the start screen shows a short line 'Sound will turn on when you press Play' before Play." ([docs/spec.md § Assumptions](../../docs/spec.md#assumptions))

### Code Evidence

- [`index.html:16-22`](../../index.html#L16-L22) at `f3e441c`: only painting canvas and Play button
- [`src/main.ts:1-8`](../../src/main.ts#L1-L8) at `f3e441c`: no input handling

### Screens (judged on screenshots of the running app)

- **Start screen, wide 1280×720**: Title 아리랑 · Arirang, painting panel left, six ink-black strings with wooden bridges and key buttons S D F J K L on right, Play button, the sound line, celadon-grey palette.
- **Start screen, narrow 390×844, after pressing D**: Painting panel above (~30% height), strings below, D string deep indigo with key lit.

## Assumptions

- Strings are HTML buttons styled per docs/mockups/f1; pluck emits an onPluck(index) hook that a later item connects to audio.
- Play stays inert beyond the placeholder in this item.
- Out of scope: audio
- Out of scope: song play

---

*Rendered by Flow Factory from FF-4 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
