# Feature Specification: Open /?auto=1 to watch a perfect run reach 32 of 32

**Feature Branch**: `flow-factory/ff-39-open-auto-1-to-watch-a-perfect-run-reach-022b`

**Work Item**: FF-39 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "The docs say auto=1 yields 32 of 32 and a complete painting. parseLink ignores auto and nothing plays itself."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open /?auto=1 to watch a perfect run reach 32 of 32 (Priority: P2)

A reviewer wants to open /?auto=1 and see a self-playing perfect song, so that the full painting and result are reachable deterministically.

**Why this priority**: A documented URL state is unimplemented; it is part of milestone 10.

**Independent Test**: npm test with a fake-clock test of the auto run; open /?auto=1 and wait for '32 of 32 notes'.

**Acceptance Scenarios**:

1. **Given** the URL ?auto=1, **When** parseLink is called, **Then** it returns { auto: true }; with ?auto=0 or no auto param it returns {}.
2. **Given** /?auto=1 once loaded, **When** the song runs, **Then** every note is plucked at its due time and the result shows exactly '32 of 32 notes'.
3. **Given** /?auto=1, **When** the result shows, **Then** the painting has all 32 parts drawn (body dataset hits was '32' before the result).
4. **Given** /?auto=1 and an image failed to load, **When** the page loads, **Then** the Play button stays disabled and the score text stays empty.
5. **Given** /?auto=1&screen=result&hits=28, **When** parsed, **Then** screen=result wins and the page shows '28 of 32 notes'.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "auto=1 yields 32 of 32 and a complete painting." ([docs/spec.md § 4. Open a moment by link](../../docs/spec.md#4-open-a-moment-by-link))

### Code Evidence

- [`src/link.ts:24-33`](../../src/link.ts#L24-L33) at `c3a6687`: only screen=result and at+freeze are parsed
- [`src/main.ts:64-72`](../../src/main.ts#L64-L72) at `c3a6687`: no auto handling
- [`src/play.ts:255-273`](../../src/play.ts#L255-L273) at `c3a6687`: pluckInRun judges plucks by song time

## Assumptions

- Auto drives the same pluck path as a player at each note's due time, without a click.
- The red sun is not part of this item; its image was rejected and is missing.
- Out of scope: red sun image
- Out of scope: assets/

---

*Rendered by Flow Factory from FF-39 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
