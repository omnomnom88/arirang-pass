# Feature Specification: Set up the TypeScript + Vite project with Vitest and an Arirang Pass title page

**Feature Branch**: `flow-factory/ff-1-set-up-the-typescript-vite-project-with-3b3a`

**Work Item**: FF-1 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by omnomnom88 · feature

**Input**: Proposed by the Flow Factory Planner: "The spec requires a TypeScript + Vite static site tested with `npm test`, but there is no package.json, index.html or src."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Set up the TypeScript + Vite project with Vitest and an Arirang Pass title page (Priority: P1)

As a player and a developer, I need `npm run dev` to show an Arirang Pass page and `npm test` to pass, so that later milestones have a running, tested base.

**Why this priority**: The repo has only docs; nothing can be started or tested, and CI only echoes 'No package.json yet'. Every later milestone builds on this.

**Independent Test**: Run `npm install && npm test && npm run build`, then `npm run dev` and open the page to see the title and Play button.

**Acceptance Scenarios**:

1. **Given** a fresh checkout, **When** `npm install && npm test` runs, **Then** Vitest exits 0 with at least 1 passing test (a pure function in src/ asserting the song duration equals 16 bars × 9 thirds × 0.3 = 43.2).
2. **Given** `npm run build`, **When** it finishes, **Then** it exits 0 and writes dist/index.html, with 0 image or audio files in dist.
3. **Given** `npm run dev` is open at /, **When** the page loads, **Then** the h1 text is exactly '아리랑 · Arirang', exactly 1 button labelled 'Play' exists, and 1 canvas element exists.
4. **Given** the page at 390×844, **When** it renders, **Then** document.documentElement.scrollWidth is ≤ 390 and the Play button is inside the viewport.
5. **Given** the Play button is clicked in this skeleton, **When** clicked, **Then** 0 console errors are logged and the h1 text is still '아리랑 · Arirang'.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "TypeScript + Vite static site, 2D canvas for the game, HTML for buttons/title/result, Web Audio API for all sound (Karplus-Strong strings, synthesized drums); no assets (pitch)" ([docs/spec.md § Technology](../../docs/spec.md#technology))
- **FR-002**: "Tests run with `npm test`" ([docs/spec.md § Technology](../../docs/spec.md#technology))

### Code Evidence

- [`.github/workflows/ci.yml:18-27`](../../.github/workflows/ci.yml#L18-L27) at `1bb0b48`: CI runs npm install and npm test only when package.json exists; none exists yet

### Screens (judged on screenshots of the running app)

- **Title page at 1280×720 and 390×844**: Celadon-grey (#dde3dc) background, serif heading '아리랑 · Arirang' in ink-black, one indigo (#2a3a78) 'Play' button with 4px radius, a canvas area; styled, not raw HTML.

## Assumptions

- Vitest is the test runner; TypeScript strict mode on.
- Styling uses colors, fonts and radius from docs/mockups/tokens.css.
- The Play button is a placeholder with no behavior; strings and audio belong to later milestones.
- A small song-timing constants module is the one sample unit-tested function.
- Out of scope: Audio, strings, song play, result screen
- Out of scope: CI workflow changes

---

*Rendered by Flow Factory from FF-1 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
