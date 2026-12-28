# Feature Specification: Open /?at=12.5&freeze=1: the game stands still at that second

**Feature Branch**: `flow-factory/ff-38-open-at-12-5-freeze-1-the-game-stands-st-bf55`

**Work Item**: FF-38 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "parseLink in src/link.ts only understands screen=result&hits=N, and src/main.ts only wires that case. at= and freeze= are not parsed anywhere, so /?at=12.5&freeze=1 shows the normal start screen instead of a game standing still at 12.5 s."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open /?at=12.5&freeze=1: the game stands still at that second (Priority: P2)

A reviewer or tester needs to open /?at=12.5&freeze=1 and see the game standing still at 12.5 s, so that the same moment can be checked and screenshotted every time.

**Why this priority**: The spec's 'Open a moment by link' flow lists this URL, and Milestone 10 asks for deterministic states; today at= and freeze= are ignored and the start screen shows instead.

**Independent Test**: npm test (new link tests and a jsdom test of main for ?at=12.5&freeze=1 checking body.dataset.frozen and no frame requests).

**Acceptance Scenarios**:

1. **Given** the query '?at=12.5&freeze=1', **When** parseLink is called, **Then** it returns { at: 12.5, freeze: true } (screen stays undefined).
2. **Given** '?at=12.5' without freeze, or '?freeze=1' without at, **When** parseLink is called, **Then** it returns {} (freeze needs both).
3. **Given** '?at=-3', '?at=999' or '?at=abc' with freeze=1, **When** parseLink is called, **Then** at is 0, 43.2 and 0 respectively (43.2 is the song length in seconds); a unit test covers each.
4. **Given** the page is opened at /?at=12.5&freeze=1 and loading finishes, **When** it renders, **Then** the stage canvas draws the notes that fallingNotes(12500, empty set, 0) returns, document.body.dataset.frozen is '12.5', the Play button is hidden and no animation frame is requested afterwards.
5. **Given** /?screen=result&hits=28 is opened, **When** it renders, **Then** the result shows '28 of 32 notes' (existing behaviour unchanged).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Open /?at=12.5&freeze=1: the game stands still at 12.5 s." ([docs/spec.md § 4. Open a moment by link](../../docs/spec.md#4-open-a-moment-by-link))

### Code Evidence

- [`src/link.ts:5-19`](../../src/link.ts#L5-L19) at `ac516fe`: Link type and parseLink only support screen=result
- [`src/main.ts:38-45`](../../src/main.ts#L38-L45) at `ac516fe`: only the result link is wired
- [`src/stage.ts:14-68`](../../src/stage.ts#L14-L68) at `ac516fe`: createStage draws falling notes on the strings
- [`src/notes.ts:32`](../../src/notes.ts#L32) at `ac516fe`: fallingNotes(nowMs, hit, latencyMs) gives the notes at a time

### Screens (judged on screenshots of the running app)

- **/?at=12.5&freeze=1, frozen game**: The normal game screen (paper background, ink strings, empty painting) with falling notes drawn on the strings at the positions for 12.5 s, no Play button, nothing moving.

## Assumptions

- at is in seconds of song time (0 = song start, 43.2 = end), so the stage shows fallingNotes(at*1000).
- A frozen page has no hits (empty painting) and no sound; clicking strings does not start a run.
- auto=1 is left to a later item; it touches play.ts and would conflict.
- Red sun image is missing (FF-31 rejected) and is not part of this item.
- Out of scope: auto=1
- Out of scope: red-sun.png
- Out of scope: assets/

---

*Rendered by Flow Factory from FF-38 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
