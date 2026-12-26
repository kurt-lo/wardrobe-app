# app-appearance Specification

## Purpose

Defines how the owner chooses between light and dark appearance, and how the translucent style stays readable and usable.

## Requirements

### Requirement: Appearance choice
The system SHALL offer an appearance setting with the choices System, Light and Dark. System SHALL be the default and SHALL follow the device's setting while the app is open. Light and Dark SHALL override the device's setting. A choice SHALL apply immediately to every screen, without a restart.

#### Scenario: System by default
- **WHEN** no appearance has been chosen and the device switches from light to dark
- **THEN** the app switches to its dark appearance

#### Scenario: Choose dark
- **WHEN** the device is in light mode and the user chooses Dark in Settings
- **THEN** every screen uses the dark appearance immediately

#### Scenario: Return to system
- **WHEN** the user has chosen Dark and then chooses System while the device is in light mode
- **THEN** the app uses its light appearance and follows the device again

### Requirement: Appearance choice is remembered
The system SHALL store the appearance choice on the device and apply it on the next launch before any main screen is shown. A stored value that is not recognized SHALL be treated as System.

#### Scenario: Choice kept after restart
- **WHEN** the user chooses Dark, closes the app and opens it again with the device in light mode
- **THEN** the first main screen shown uses the dark appearance

#### Scenario: Unrecognized stored choice
- **WHEN** the stored appearance value is not System, Light or Dark
- **THEN** the app follows the device's setting and Settings shows System as chosen

### Requirement: Readable text on translucent surfaces
Text on translucent surfaces and on the background SHALL meet a contrast of 4.5:1 against every background color that can show through, in both appearances. Text on the floating bar SHALL stay readable whatever content scrolls beneath it.

#### Scenario: Text over the light background
- **WHEN** any text color is measured on a card or directly on the background, at each color of the light background
- **THEN** the contrast is at least 4.5:1

#### Scenario: Bar over a photo
- **WHEN** a black or a white photo is directly behind the floating bar
- **THEN** the bar's labels meet 4.5:1 and its icons meet 3:1

### Requirement: Glass has a solid fallback
Where live blur is unavailable, or the system's reduce-transparency setting is on, the system SHALL show the floating bar with a solid background. All controls SHALL keep the same position and function.

#### Scenario: Blur unavailable
- **WHEN** the device does not support efficient live blur
- **THEN** the floating bar has a solid background and every tab still works

#### Scenario: Reduce transparency
- **WHEN** the system's reduce-transparency setting is turned on while the app is open
- **THEN** the floating bar changes to a solid background

### Requirement: One main action
Each main screen SHALL show at most one filled main action in its content at a time. Icon-only buttons SHALL have an accessible name that says what they do.

#### Scenario: Main action with a suggestion
- **WHEN** a suggested outfit is open
- **THEN** Wear today is the only filled action in the content, and saving and rejecting remain available
