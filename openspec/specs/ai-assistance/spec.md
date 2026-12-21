# ai-assistance Specification

## Purpose

Defines the optional cloud AI that ranks and explains outfits and analyzes photos on request, including its privacy limits, cost cap and fallback to the offline rule engine.

## Requirements

### Requirement: AI is optional
The system SHALL provide full functionality with the AI disabled, unconfigured or unreachable. AI features SHALL be off until the user enters an AI key in settings.

#### Scenario: No key
- **WHEN** no AI key is configured
- **THEN** outfits come from the rule engine and no network request to an AI provider is made

### Requirement: User-supplied AI key
The system SHALL let the user enter, replace and remove their own AI key in settings. The key SHALL be stored only in the platform's secure storage, SHALL NOT appear in exports or logs, and SHALL NOT be sent anywhere except the configured provider.

#### Scenario: Key saved
- **WHEN** the user enters a key and saves
- **THEN** it is stored in secure storage and AI features become available

#### Scenario: Key removed
- **WHEN** the user removes the key
- **THEN** it is deleted from secure storage and AI features turn off

### Requirement: Provider interface
The system SHALL reach AI through a single provider interface so the provider can be replaced without changing outfit, closet or settings behavior.

#### Scenario: Switch provider
- **WHEN** the configured provider is replaced by another that implements the interface
- **THEN** AI ranking and photo analysis work without other changes

### Requirement: AI outfit ranking
When AI is enabled, the system SHALL send the AI the rule engine's valid candidate outfits as metadata only (category, color, season, tags, formality), the context (weather, occasion) and the profile summary. The AI SHALL only rank and explain candidates. The system SHALL discard any AI result that names an outfit or item not in the candidate set.

#### Scenario: Metadata only
- **WHEN** a ranking request is sent
- **THEN** it contains no photos, names, brands, notes or user identifiers

#### Scenario: Invalid AI answer
- **WHEN** the AI returns an item that was not a candidate
- **THEN** the system ignores the AI result and shows the rule engine's order

### Requirement: Daily call cap
The system SHALL limit AI calls per local day to a configurable cap, defaulting to 10, counting both ranking and photo analysis. When the cap is reached the system SHALL use the rule engine and tell the user the cap was reached.

#### Scenario: Cap reached
- **WHEN** the day's calls equal the cap
- **THEN** no AI request is sent and outfits come from the rule engine

#### Scenario: New day
- **WHEN** the local date changes
- **THEN** the call count resets to zero

### Requirement: Fallback on failure
When an AI request fails, times out or is rate limited, the system SHALL show the rule engine's result without blocking the user.

#### Scenario: Provider error
- **WHEN** the provider returns an error
- **THEN** the rule engine's outfits are shown and a brief notice says AI was unavailable

### Requirement: Photo analysis on request
The system SHALL send a photo to the AI only when the user taps Analyze photo. The first time, it SHALL show a notice stating that the photo will be sent to a third-party provider, and SHALL send nothing until the user confirms. The user SHALL be able to skip analysis and fill the fields manually, and analysis results SHALL fill the fields as editable suggestions.

#### Scenario: First use notice
- **WHEN** the user taps Analyze photo for the first time
- **THEN** a notice says the photo goes to a third-party provider and the photo is sent only after the user confirms

#### Scenario: Decline
- **WHEN** the user declines the notice
- **THEN** no photo is sent and the user can fill the fields manually

#### Scenario: Results editable
- **WHEN** analysis returns category, color, season and tags
- **THEN** those values prefill the item fields and the user can change them before saving

#### Scenario: Weather tags suggested
- **WHEN** analysis of a photo of a rain jacket returns waterproof
- **THEN** the waterproof weather tag is preselected as a suggestion the user can untick

#### Scenario: Only fixed weather tags
- **WHEN** analysis returns a weather-related term that is not waterproof, suede or warm
- **THEN** it is not set as a weather tag and may only be offered as a free-form tag

### Requirement: Photo analysis needs internet
The system SHALL require network access for photo analysis. When offline, it SHALL disable the action, explain why, and leave manual entry available.

#### Scenario: Offline
- **WHEN** the device has no network and the user views Analyze photo
- **THEN** the action is disabled with a message that internet is required
