# Feature Specification: Reveal the mountain pass in 32 brush-edged parts as big notes are hit

**Feature Branch**: `flow-factory/ff-34-reveal-the-mountain-pass-in-32-brush-edg-1dc6`

**Work Item**: FF-34 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "gridCells and strokeSlots exist in src/painting.ts, and play.ts publishes data-strokes on each hit, but main.ts only calls drawEmptyPass and nothing draws image pieces or masks."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Reveal the mountain pass in 32 brush-edged parts as big notes are hit (Priority: P1)

A player needs each big-note hit to reveal its fixed part of the mountain-pass painting, so that the ink painting grows from their playing and missed notes leave gaps.

**Why this priority**: The loaded mountain-pass.png is never drawn; the painting panel shows only a dashed outline, so the game's central reward is missing from the song flow.

**Independent Test**: npm test; then npm run dev, press Play, hit big notes and see parts of the pass appear in song order in the painting panel.

**Acceptance Scenarios**:

1. **Given** the loaded assets/images/mountain-pass.png (1536x1024) and a hit set containing only the 1st big note, **When** the painting is redrawn, **Then** the file's cell 0 (192x256 source pixels) is drawn once with source rect (0,0,192,256).
2. **Given** big notes 1 and 3 hit but not 2, **When** the painting is redrawn, **Then** the file is drawn for cells 0 and 2 only (2 calls) and cell 1 stays unpainted.
3. **Given** a cell index n, **When** its brush-edged mask path is built twice, **Then** both paths are identical and every point lies within 8 px of the cell rectangle.
4. **Given** the song is playing and the player plucks a big note correctly, **When** the hit is judged, **Then** the painting is redrawn and document.body.dataset.strokes gains one '1' at that note's slot.
5. **Given** mountain-pass.png failed to load (loadMountainPass resolves null), **When** a hit occurs, **Then** the file is drawn 0 times, no error is thrown and data-hits increases by 1.
6. **Given** a unit test file src/painting.test.ts, **When** npm test runs, **Then** tests for the mask, per-cell drawing with a fake 2D context, and redraw on hit all pass.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "hit n reveals piece n, so missed notes leave gaps in place." ([docs/spec.md § Assumptions](../../docs/spec.md#assumptions))

### Code Evidence

- [`src/painting.ts:7-41`](../../src/painting.ts#L7-L41) at `63dabbe`: strokeSlots and gridCells exist but no drawing of image cells
- [`src/main.ts:8-12`](../../src/main.ts#L8-L12) at `63dabbe`: only drawEmptyPass is called
- [`src/play.ts:78-82`](../../src/play.ts#L78-L82) at `63dabbe`: showScore publishes strokes; the painting is not redrawn

### Screens (judged on screenshots of the running app)

- **Game during play, some big notes hit**: The painting panel shows assets/images/mountain-pass.png only in the hit cells, with soft irregular brush edges, on celadon-grey paper, with gaps where notes were missed; no glow, particles or shake.

### Artwork (image files these screens show)

- `assets/images/mountain-pass.png`: assets/images/mountain-pass.png: landscape of mountain pass on plain white, no sun, no text; split into 32 pieces in the painting area

## Assumptions

- The ink look comes from the existing image file; red sun is not drawn here because red-sun.png was rejected and is missing.
- Brush edge is a slightly irregular rounded path seeded by the cell index.
- Drawing reuses the cached loadMountainPass() promise.
- Reduced-motion handling is left to a later item.
- Out of scope: red-sun.png
- Out of scope: result screen
- Out of scope: URL states

---

*Rendered by Flow Factory from FF-34 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
