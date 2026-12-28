# Feature Specification: Pure painting progress: which of the 32 strokes the hit big notes have drawn

**Feature Branch**: `flow-factory/ff-11-pure-painting-progress-which-of-the-32-s-1309`

**Work Item**: FF-11 · version 2 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "The docs say the nth hit big note adds stroke n at its own index and painting progress is a pure unit-tested function. src/painting.ts only has drawEmptyPass, and play.ts only counts hits (run.hit.size) without mapping them to strokes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pure painting progress: which of the 32 strokes the hit big notes have drawn (Priority: P2)

A player needs each hit big note to add its own stroke in fixed song order, so the painting later shows gaps where notes were missed.

**Why this priority**: The milestone's last piece, a stroke counter feeding the painting, and the spec's pure painting-progress function are missing; the result milestone builds on it.

**Independent Test**: npm test: painting.test.ts and play.test.ts pass.

**Acceptance Scenarios**:

1. Given an empty hit set, strokeSlots(hit) returns an array of length 32 containing only false values. The function does not mutate its input and requires no browser APIs.
2. Given the NOTES indices of the 1st, 3rd and 32nd big notes in the hit set, strokeSlots(hit) returns true only at indices 0, 2 and 31, with exactly three true values.
3. Given all 32 big-note indices hit, strokeSlots(hit) returns 32 true values. Adding small-note indices to any hit set does not change the returned slots.
4. During a run, document.body.dataset.strokes contains exactly 32 characters encoding strokeSlots(run.hit), with '1' for true and '0' for false in big-note order. It starts as 32 zeros; after hitting only the 2nd big note, only zero-based position 1 is '1'. It updates after successful hits, remains unchanged on misses, and the attribute is removed when the song ends.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Strokes appear in fixed song order: the nth hit big note adds stroke n's position of its own index, so missed notes leave gaps in place." ([docs/spec.md § Assumptions](../../docs/spec.md#assumptions))

### Code Evidence

- [`src/painting.ts:1-39`](../../src/painting.ts#L1-L39) at `7225c82`: only drawEmptyPass; no stroke progress
- [`src/game.ts:59-76`](../../src/game.ts#L59-L76) at `7225c82`: run.hit holds NOTES indices of hit big notes
- [`src/play.ts:112`](../../src/play.ts#L112) at `7225c82`: only the hit count is published

## Assumptions

- Stroke n corresponds to the nth big note in NOTES order (index among big notes).
- Progress is published as body data-strokes, a 32-character 0/1 string, for later painting and tests.
- Out of scope: drawing strokes on canvas
- Out of scope: result screen
- Out of scope: URL states

---

*Rendered by Flow Factory from FF-11 version 2 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
