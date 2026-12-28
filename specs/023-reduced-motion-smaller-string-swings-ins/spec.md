# Feature Specification: Reduced motion: smaller string swings instead of none

**Feature Branch**: `flow-factory/ff-35-reduced-motion-smaller-string-swings-ins-daef`

**Work Item**: FF-35 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · fix

**Input**: Proposed by the Flow Factory Planner: "Docs say reduced motion gives smaller swings; CSS sets animation: none under prefers-reduced-motion."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reduced motion: smaller string swings instead of none (Priority: P3)

A player who prefers reduced motion should still see plucked strings respond, with a smaller swing rather than none.

**Why this priority**: Documented accessibility rule only half met; strings show no motion at all.

**Independent Test**: Run npm test; the updated layout test checks the animation name under emulated reduced motion.

**Acceptance Scenarios**:

1. **Given** prefers-reduced-motion: reduce, **When** a string is plucked, **Then** its .line animation-name is 'swing-small' and its peak translateX is 2px or less.
2. **Given** no reduced-motion preference, **When** a string is plucked, **Then** animation-name is 'swing' with the 6px peak.
3. **Given** reduced motion, **When** a string is plucked, **Then** it still has classes 'on' and 'swing' and its key background is indigo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "reduced motion gives smaller swings and parts revealed without animation" ([docs/spec.md § Quality bar](../../docs/spec.md#quality-bar))

### Code Evidence

- [`src/styles.css:229-233`](../../src/styles.css#L229-L233) at `84dfe85`: animation none under reduced motion
- [`src/layout.test.ts:137-159`](../../src/layout.test.ts#L137-L159) at `84dfe85`: layout test covers reduced-motion pluck

### Screens (judged on screenshots of the running app)

- **Play screen, string plucked with reduced motion**: The plucked line shifts by at most 2px and returns; key lit indigo.

## Assumptions

- Painting reveal has no animation today, so nothing else needs changing.
- src/layout.test.ts is updated: its reduced-motion expectation changes from no animation to 'swing-small'.
- Out of scope: painting reveal

---

*Rendered by Flow Factory from FF-35 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
