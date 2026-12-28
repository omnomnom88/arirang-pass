# Feature Specification: Pure 8x4 grid split of the painting into 32 numbered cells

**Feature Branch**: `flow-factory/ff-29-pure-8x4-grid-split-of-the-painting-into-3e4e`

**Work Item**: FF-29 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Spec says mountain-pass.png is split by a fixed grid into 32 pieces in song order; src/painting.ts has only strokeSlots and no grid split."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pure 8x4 grid split of the painting into 32 numbered cells (Priority: P2)

As a developer I need a tested function that maps hit n to grid cell n so the painting can later reveal pieces in song order.

**Why this priority**: Milestone 6 plan requires it before the result painting can be built.

**Independent Test**: npm test -- painting

**Acceptance Scenarios**:

1. **Given** an image of 1600x800 px, **When** gridCells(1600,800) is called, **Then** it returns 32 cells, cell 0 is {x:0,y:0,w:200,h:200} and cell 31 is {x:1400,y:600,w:200,h:200}.
2. **Given** any cells result, **When** read in order, **Then** index n is row floor(n/8), column n%8 (row-major song order).
3. **Given** width 1601 and height 803, **When** called, **Then** cells cover every pixel exactly once: the last column ends at x=1601 and the last row at y=803 with no gaps or overlaps.
4. **Given** width 0 or height 0, **When** called, **Then** it throws an Error containing 'size'.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "mountain-pass.png is split into 32 pieces by a fixed grid (e.g. 8×4), numbered in song order" ([docs/spec.md § Assumptions](../../docs/spec.md#assumptions))

### Code Evidence

- [`src/painting.ts:3-9`](../../src/painting.ts#L3-L9) at `7117e24`: only strokeSlots exists, no grid split

## Assumptions

- Grid is 8 columns by 4 rows, row-major, exported as gridCells(width,height).
- Remainder pixels go to the last column/row.
- Out of scope: drawing
- Out of scope: assets/

---

*Rendered by Flow Factory from FF-29 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
