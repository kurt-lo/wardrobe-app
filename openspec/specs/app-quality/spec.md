# app-quality Specification

## Purpose

Sets measurable performance and accessibility targets so the app stays fast on modest phones and usable by people with different abilities.

## Requirements

### Requirement: Startup time
The app SHALL reach an interactive closet screen within 2 seconds of cold start on a reference mid-range device with 500 items.

#### Scenario: Cold start
- **WHEN** the app is launched cold on the reference device with 500 items
- **THEN** the closet screen is interactive within 2 seconds

### Requirement: Scrolling performance
The closet list SHALL scroll at 55 fps or better with 1000 items, loading thumbnails rather than full photos. This target is verified by a manual check on a physical reference device before each release, not by automated tests.

#### Scenario: Large closet
- **WHEN** the release checklist is run on the reference device with 1000 items
- **THEN** scrolling holds at or above 55 fps and thumbnails are used, and the result is recorded

### Requirement: AI suggestion path timing
When AI is enabled and under its daily cap, the rule engine's suggestions SHALL be shown first, within the suggestion speed target. The AI ranking SHALL replace them only if it arrives within 5 seconds of the request; otherwise the request SHALL be abandoned, the rule engine order SHALL remain, and a brief notice SHALL be shown. The user SHALL be able to act on the displayed outfits while waiting.

#### Scenario: AI answers in time
- **WHEN** the AI responds in 2 seconds
- **THEN** the outfits are re-ordered by the AI result without losing the user's place

#### Scenario: AI too slow
- **WHEN** the AI has not responded after 5 seconds
- **THEN** the request is abandoned and the rule engine's outfits remain with an AI-unavailable notice

#### Scenario: Interaction while waiting
- **WHEN** the user rejects an outfit while an AI request is pending
- **THEN** the action completes immediately without waiting for the AI

### Requirement: Suggestion speed
The rule engine SHALL return its first suggestions within 300 ms for a closet of 500 active items on the reference device, and the screen SHALL show a result or progress within 100 ms of the request.

#### Scenario: Generate outfits
- **WHEN** suggestions are requested with 500 active items
- **THEN** results are returned within 300 ms

### Requirement: Photo storage size
The system SHALL downscale stored photos to at most 1600 px on the longest side and create thumbnails of at most 300 px.

#### Scenario: Large photo
- **WHEN** the user attaches a 4000 px photo
- **THEN** the stored photo is at most 1600 px on its longest side

### Requirement: Screen reader support
Every interactive element and every item photo SHALL have an accessible label, and all flows SHALL be usable with VoiceOver and TalkBack.

#### Scenario: Item card
- **WHEN** a screen reader focuses an item card
- **THEN** it announces the item's name, category and color

### Requirement: Touch targets and contrast
Touch targets SHALL be at least 44 by 44 pt on iOS and 48 by 48 dp on Android. Text and icon contrast SHALL meet WCAG 2.1 AA (4.5:1 for text).

#### Scenario: Buttons
- **WHEN** any button is measured
- **THEN** it meets the minimum target size

### Requirement: Text scaling and color independence
The app SHALL support system text scaling up to 200% without clipping or loss of function, and SHALL never rely on color alone to convey information; colors SHALL also be shown by name.

#### Scenario: Large text
- **WHEN** system text size is set to 200%
- **THEN** all screens remain usable with no clipped controls

### Requirement: Motion and appearance settings
The app SHALL respect the system reduced-motion setting and support light and dark appearance.

#### Scenario: Reduced motion
- **WHEN** reduced motion is enabled
- **THEN** non-essential animations are disabled
