# app-navigation Specification

## Purpose

Defines how the user moves between the top-level screens of the app and how the export reminder is shown, so the closet list keeps most of the screen.

## Requirements

### Requirement: Bottom tab navigation
The system SHALL show a bottom tab bar on the top-level screens with four tabs labeled Closet, Suggest outfit, Favorites and History. The current tab SHALL be marked by more than color alone, such as a bold label or an indicator.

#### Scenario: Switch tab
- **WHEN** the user taps the Favorites tab
- **THEN** the favorites list is shown and the Favorites tab is marked as current

#### Scenario: Tabs always reachable
- **WHEN** the user scrolls the closet list
- **THEN** the tab bar stays visible at the bottom of the screen

### Requirement: Settings from the header
The system SHALL open Settings from a labeled control in the header of each top-level screen. Settings SHALL NOT be a tab or a full-width button in the screen body.

#### Scenario: Open settings
- **WHEN** the user taps the Settings control in the header of any tab
- **THEN** the settings screen opens and the back control returns to the same tab

### Requirement: Item screens open above the tabs
The system SHALL open Add item, Edit item and Settings as screens above the tabs with a back control, and SHALL return to the tab the user came from.

#### Scenario: Add item and return
- **WHEN** the user opens Add item from the Closet tab and goes back
- **THEN** the Closet tab is shown with its search and filters as they were

### Requirement: Compact export reminder
When an export reminder is due, the system SHALL show it as a single banner above the list with an Export action and a Dismiss action. The banner SHALL NOT be pinned in a way that prevents the list from scrolling beneath it.

#### Scenario: Reminder with a long closet
- **WHEN** a reminder is due and the closet has more items than fit on the screen
- **THEN** the banner shows one message with Export and Dismiss actions and the first list items are visible below it

#### Scenario: Dismiss from the banner
- **WHEN** the user taps Dismiss on the banner
- **THEN** the banner disappears and follows the existing 7-day dismissal rule

### Requirement: Navigation meets accessibility rules
Every tab and header control SHALL meet the minimum touch target size, have an accessible name, and stay usable with system text scaling up to 200%.

#### Scenario: Large text tabs
- **WHEN** system text size is set to 200%
- **THEN** the tab labels and header controls are not clipped and can still be tapped
