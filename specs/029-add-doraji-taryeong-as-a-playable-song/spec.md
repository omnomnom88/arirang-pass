# Feature Specification: Add Doraji Taryeong as a playable song

**Feature Branch**: `flow-factory/ff-41-add-doraji-taryeong-as-a-playable-song-fce7`

**Work Item**: FF-41 · version 1 · flow `arirang-pass`

**Created**: 2026-12-29

**Status**: Approved by omnomnom88 · feature

**Input**: Added by hand: "The game currently has a single chart; the product spec explicitly excludes other songs. Expand that scope for Doraji only"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add Doraji Taryeong as a playable song

The game currently has a single chart; the product spec explicitly excludes other songs. Expand that scope for Doraji only

**Why this priority**: Not stated: the item predates priorities.

**Independent Test**: Check each acceptance scenario below on its own.

**Acceptance Scenarios**:

1. Update `docs/spec.md` to allow exactly one new playable song and document the traditional melody source and original arrangement credit.
2. Offer Doraji Taryeong on the start screen; keep Arirang selected by default and its chart and preview links unchanged.
3. Arrange Doraji for the six existing strings and drum samples, under a minute, with 32 scoreable notes and the existing no-fail painting mechanic.
4. Keep keyboard, touch, silent play, pause/resume and replay working with either song; cover both charts with tests.
5. Set **Allowed paths** to `src/` and `docs/` if the form's suggested scope doesn't already cover them. Leave a soundtrack player and new audio files out of scope.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game currently has a single chart; the product spec explicitly excludes other songs. Expand that scope for Doraji only

## Assumptions

- None recorded.

---

*Rendered by Flow Factory from FF-41 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
