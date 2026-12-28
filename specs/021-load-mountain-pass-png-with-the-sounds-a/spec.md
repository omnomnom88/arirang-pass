# Feature Specification: Load mountain-pass.png with the sounds and block Play if any file fails

**Feature Branch**: `flow-factory/ff-33-load-mountain-pass-png-with-the-sounds-a-6695`

**Work Item**: FF-33 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "src/loading.ts only waits for audio.loadAssets(); no image is loaded, so a missing mountain-pass.png would not block Play."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Load mountain-pass.png with the sounds and block Play if any file fails (Priority: P2)

A player needs Play blocked with a short message when the painting image or sounds fail to load, so that they never start a song that cannot show its painting.

**Why this priority**: Milestone 6 goal: images must load and gate Play; later painting milestones draw from the loaded image.

**Independent Test**: npm test; src/loading.test.ts covers image failure keeping Play disabled.

**Acceptance Scenarios**:

1. **Given** a fake Image loader where assets/images/mountain-pass.png loads and audio loads, **When** setUpLoading runs, **Then** Play is enabled and .msg reads 'Sound will turn on when you press Play'.
2. **Given** mountain-pass.png fails to load and audio loads, **When** setUpLoading finishes, **Then** Play has the disabled attribute and .msg has class 'err' and text 'Some files failed to load. Reload the page to try again.'
3. **Given** audio.loadAssets() resolves false and the image loads, **When** setUpLoading finishes, **Then** Play stays disabled with the same message and the image loader was called exactly 1 time (no retry).
4. **Given** loading is still pending, **When** the page is shown, **Then** Play.disabled is true.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "TypeScript + Vite static site, 2D canvas for the game, HTML for buttons/title/result, Web Audio API playing pre-made .ogg files, PNG images; no server" ([docs/spec.md § Technology](../../docs/spec.md#technology))

### Code Evidence

- [`src/loading.ts:11-19`](../../src/loading.ts#L11-L19) at `5d39629`: gate checks only sounds
- [`src/main.ts:17-19`](../../src/main.ts#L17-L19) at `5d39629`: setUpLoading(button, audio) with no images

### Screens (judged on screenshots of the running app)

- **Start screen, image failed**: Play button visibly disabled and the status line in the error style reading 'Some files failed to load. Reload the page to try again.', in the existing ink-painting style, no retry button.

### Artwork (image files these screens show)

- `assets/images/mountain-pass.png`: assets/images/mountain-pass.png: landscape of mountain pass on plain white, no sun, no text; split into 32 pieces in the painting area

## Assumptions

- Images load via a new src/images.ts using Vite-imported URLs, like sounds.ts, exposing the loaded HTMLImageElement for later painting use.
- The failure message is generalized from the sounds-only text; existing tests checking FAILED_MESSAGE are updated.
- red-sun.png is added to the gate in a later item once the file exists.
- Out of scope: drawing or revealing the painting
- Out of scope: result screen
- Out of scope: assets/

---

*Rendered by Flow Factory from FF-33 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
