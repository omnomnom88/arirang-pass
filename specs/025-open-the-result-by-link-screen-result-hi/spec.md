# Feature Specification: Open the result by link: /?screen=result&hits=N

**Feature Branch**: `flow-factory/ff-37-open-the-result-by-link-screen-result-hi-c81c`

**Work Item**: FF-37 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "The spec says /?screen=result&hits=28 shows the result for 28 hits. src/main.ts reads no URL parameters, so the link shows the normal start screen."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the result by link: /?screen=result&hits=N (Priority: P2)

A reviewer or player wants to open /?screen=result&hits=28 to see the 28-hit result directly, so that the result screen can be checked without playing the song.

**Why this priority**: The documented link flow 'Open a moment by link' has no code at all; the result link is its smallest deterministic piece.

**Independent Test**: npm test (link parser unit tests and a page test with location search '?screen=result&hits=28').

**Acceptance Scenarios**:

1. Given a pure parseLink(search) in src/link.ts, when called with '?screen=result&hits=28' then it returns {screen:'result', hits:28}; with '' it returns {} (unit tests).
2. **Given** '?screen=result&hits=99' or '?screen=result&hits=-1' or 'hits=abc', **When** parsed, **Then** hits is clamped to 32, 0 and 0 respectively; with no hits param it is 0.
3. **Given** the page opened at /?screen=result&hits=28, **When** it has loaded, **Then** the result section is visible with score text exactly '28 of 32 notes', the game area is hidden and the result painting shows 28 of 32 parts.
4. **Given** the page opened at /?screen=result&hits=0, **When** loaded, **Then** the score text is '0 of 32 notes' and no error is thrown.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Open /?screen=result&hits=28: the result for 28 hits shows." ([docs/spec.md § 4. Open a moment by link](../../docs/spec.md#4-open-a-moment-by-link))

### Code Evidence

- [`src/main.ts:1-47`](../../src/main.ts#L1-L47) at `de9c636`: no parsing of screen or hits
- [`src/play.ts:121-134`](../../src/play.ts#L121-L134) at `de9c636`: showResult is internal and takes a hit set

### Screens (judged on screenshots of the running app)

- **Result via link, 28 hits**: Result section with the large partly painted pass, '28 of 32 notes' and one Play again button; styled like the normal result.

## Assumptions

- Hits n reveal the first n of the 32 parts (indices 0..n-1).
- at=, freeze= and auto= are left to later items.
- The result is drawn after mountain-pass.png has loaded.
- No red sun is drawn by this item.
- Out of scope: at, freeze, auto parameters
- Out of scope: assets/
- Out of scope: red sun

---

*Rendered by Flow Factory from FF-37 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
