# Feature Specification: Key, click and touch input plucks strings and unlocks audio

**Feature Branch**: `flow-factory/ff-5-key-click-and-touch-input-plucks-strings-ac52`

**Work Item**: FF-5 · version 1 · flow `arirang-pass`

**Created**: 2026-12-28

**Status**: Approved by Autopilot (AI) · feature

**Input**: Proposed by the Flow Factory Planner: "Spec says plucking before Play makes sound and the first pluck resumes the AudioContext. main.ts only draws an empty canvas; no key, click or touch handling exists."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Key, click and touch input plucks strings and unlocks audio (Priority: P2)

A first-time player wants to pluck strings with S D F J K L, a click or a tap before pressing Play, so that they hear the instrument and can play without a mouse.

**Why this priority**: Milestone 2 goal: plucking before Play is part of the first main flow and the page currently has no input at all.

**Independent Test**: npm test; in the browser press S..L and click strings to hear and see them swing.

**Acceptance Scenarios**:

1. **Given** the start screen, **When** keys S, D, F, J, K, L are pressed, **Then** strings 1..6 are plucked (synth called with D4,E4,G4,A4,B4,D5 respectively) and each string's swing starts.
2. **Given** a pointerdown (mouse or touch) on string 3's area, **When** it fires, **Then** the pluck count for string 3 is 1 and AudioContext resume() is called once.
3. **Given** a held key producing 5 repeat keydown events after the first, **When** they arrive, **Then** the pluck count is 1 for that press.
4. **Given** AudioContext resume rejects, **When** a string is plucked, **Then** the pluck handler returns without throwing (0 uncaught errors) and the swing state of that string is 'swinging'.
5. **Given** the unit test for key mapping, **When** the key 'A' is pressed, **Then** the mapping returns null and 0 plucks occur.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "the Play button (and first string pluck) resumes the AudioContext" ([docs/spec.md § Assumptions](../../docs/spec.md#assumptions))

### Code Evidence

- [`src/main.ts:1-8`](../../src/main.ts#L1-L8) at `a9d047c`: no input handlers

### Screens (judged on screenshots of the running app)

- **Start screen, string plucked**: The plucked string swings and darkens to indigo while other strings stay ink-black; layout unchanged.

## Assumptions

- Key mapping is case-insensitive.
- Uses the synth API from FF-3 and the start screen drawing from FF-4.
- Out of scope: song play
- Out of scope: drums

---

*Rendered by Flow Factory from FF-5 version 1 in the layout of GitHub Spec Kit's spec template (MIT License). The pull request that implements the item adds this file unchanged.*
