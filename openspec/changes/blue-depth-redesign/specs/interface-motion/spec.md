# Spec Delta

## Purpose

Defines how the interface responds when the owner presses, selects or completes something, so touches feel acknowledged without slowing the app or excluding people who avoid motion.

## ADDED Requirements

### Requirement: Press feedback
Every button, card, chip and tab SHALL visibly respond while it is pressed and SHALL return to its normal state when released or when the press is cancelled. A press that turns into a scroll SHALL NOT trigger the control.

#### Scenario: Press and release
- **WHEN** the user presses a button and releases it
- **THEN** the button looks pressed during the touch, returns to normal afterwards and its action runs once

#### Scenario: Press turns into a scroll
- **WHEN** the user presses an item card and then scrolls
- **THEN** the card returns to normal and the item does not open

### Requirement: Selection feedback
When the user selects a chip, a category, a switch option or a tab, the change of selection SHALL be animated. The selection SHALL also be marked by more than color alone once the animation ends.

#### Scenario: Select a chip
- **WHEN** the user selects a chip
- **THEN** the chip changes to its selected look and shows a mark besides its color

#### Scenario: Tab marker moves
- **WHEN** the user taps another tab
- **THEN** the marker moves to that tab and its name becomes visible

### Requirement: Completed actions are confirmed
Saving a favorite and logging an outfit as worn SHALL show a short visual confirmation on the control that was used, and the result SHALL be announced to screen readers.

#### Scenario: Favorite confirmed
- **WHEN** the user saves an outfit as a favorite
- **THEN** the heart fills with a short animation and the saved state is announced

#### Scenario: Worn confirmed
- **WHEN** the user taps Wear today
- **THEN** the button changes to a check mark before the ready outfits are shown again

### Requirement: Motion never blocks the user
An action SHALL take effect when it is tapped, not when its animation ends. An animation SHALL NOT keep the user from the next screen or control for more than half a second.

#### Scenario: Action saved before the animation ends
- **WHEN** the user taps Wear today and leaves the app during the confirmation
- **THEN** the outfit is recorded as worn

#### Scenario: Quick taps
- **WHEN** the user taps a second tab while the marker is still moving to the first
- **THEN** the second tab opens and the marker ends there

### Requirement: Same feedback without motion
When the system's reduced-motion setting is on, controls SHALL change state at once without moving, scaling or sliding, and every state change and confirmation SHALL still be visible. Turning the setting on or off SHALL apply while the app is open.

#### Scenario: Reduced motion selection
- **WHEN** reduced motion is on and the user selects a chip or another tab
- **THEN** the new selection is shown at once with no movement

#### Scenario: Reduced motion confirmation
- **WHEN** reduced motion is on and the user taps Wear today
- **THEN** the check mark is shown without an animation and the outfit is recorded
