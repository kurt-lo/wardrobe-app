# app-navigation Specification

## Purpose

Defines how the user moves between the top-level screens of the app and how the export reminder is shown, so the closet list keeps most of the screen.

## Requirements

### Requirement: Bottom tab navigation
The system SHALL show a floating bottom bar on the top-level screens with three tabs named Today, Closet and Outfits. Every tab SHALL have an icon and an accessible name. The current tab SHALL also show its name as text and SHALL be marked by more than color alone. The app SHALL open on the Today tab.

#### Scenario: Switch tab
- **WHEN** the user taps the Outfits tab
- **THEN** the Outfits screen is shown and the Outfits tab is marked as current with its name visible

#### Scenario: Tabs always reachable
- **WHEN** the user scrolls the closet list
- **THEN** the bottom bar stays visible at the bottom of the screen

### Requirement: Settings from the header
The system SHALL open Settings from a gear button with the accessible name Settings at the top of each top-level screen. Settings SHALL NOT be a tab or a full-width button in the screen body.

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
Every tab, the Add item button and every header control SHALL meet the minimum touch target size, have an accessible name, and stay usable with system text scaling up to 200%.

#### Scenario: Large text tabs
- **WHEN** system text size is set to 200%
- **THEN** the current tab's name, the other tabs, the Add item button and header controls are not clipped and can still be tapped

### Requirement: Add item from every tab
The system SHALL show a round Add item button beside the bottom tabs on every top-level screen. It SHALL NOT be presented as a tab.

#### Scenario: Add item from any tab
- **WHEN** the user taps the Add item button on the Today, Closet or Outfits tab
- **THEN** the Add item screen opens, and going back returns to the same tab

### Requirement: Favorites and History share the Outfits tab
The Outfits tab SHALL show either favorites or history, chosen with a switch at the top that marks the current choice by more than color alone. Favorites SHALL be shown first when the app starts, and the choice SHALL be kept while the user moves between tabs.

#### Scenario: Open history
- **WHEN** the user opens the Outfits tab and chooses History
- **THEN** past ratings and worn outfits are listed and History is marked as current

#### Scenario: Outfits choice kept between tabs
- **WHEN** the user chooses History, opens the Closet tab and returns to Outfits
- **THEN** History is still shown

### Requirement: Content clears the floating bar
Content SHALL be able to scroll clear of the floating bar on every top-level screen, and the bar SHALL stay clear of the device's own navigation area. The bar SHALL be hidden while the on-screen keyboard is open.

#### Scenario: Last item reachable
- **WHEN** the user scrolls to the end of a list on any tab
- **THEN** the last item is fully visible above the floating bar and can be tapped

#### Scenario: Keyboard open
- **WHEN** the user types in the closet search with the on-screen keyboard open
- **THEN** the floating bar is hidden, and it returns when the keyboard closes
