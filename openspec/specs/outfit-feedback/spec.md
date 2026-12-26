# outfit-feedback Specification

## Purpose

Captures what the owner does with suggested outfits and turns that history into recent-wear handling and a preference profile that improves later suggestions.

## Requirements

### Requirement: Outfit actions
The system SHALL let the user save an opened outfit as a favorite, log it as worn today, and reject it. After wearing or rejecting an outfit the system SHALL return to the ready outfits. A rejected outfit SHALL stay out of the ready outfits for the rest of the day, unless the user refreshes them.

#### Scenario: Save favorite
- **WHEN** the user saves a suggested outfit
- **THEN** it appears in the favorites list

#### Scenario: Log as worn
- **WHEN** the user logs an outfit as worn today
- **THEN** a worn rating is recorded for today and each item's last worn date is updated

#### Scenario: Reject
- **WHEN** the user rejects an outfit
- **THEN** a disliked rating is recorded and a different outfit is shown

#### Scenario: Action on the opened outfit
- **WHEN** the user opens an outfit other than the first and acts on it
- **THEN** the action applies to that outfit

#### Scenario: Rejected today stays away
- **WHEN** the user rejects an outfit and reopens the app the same day
- **THEN** that outfit is not among the ready outfits

### Requirement: Ratings with context
The system SHALL store each rating with one value of liked, disliked or worn, the items in the outfit, the context at that moment (weather and occasion) and the date.

#### Scenario: Rating stored
- **WHEN** the user likes an outfit while it is 12 °C and the occasion is work
- **THEN** the stored rating has value liked, the item identifiers, temperature 12 °C, occasion work and today's date

### Requirement: Recent wear lowers priority
The system SHALL treat an item worn within the recent-wear window as lower priority, and SHALL exclude it only when valid alternatives exist. The window SHALL default to 3 days and be configurable. An outfit identical to one worn within the window SHALL be treated the same way.

#### Scenario: Alternatives exist
- **WHEN** an item was worn yesterday and other eligible items fill the same slot
- **THEN** the item is not used in suggestions

#### Scenario: No alternatives
- **WHEN** a recently worn item is the only eligible item for a required slot
- **THEN** it is still used and the outfit is marked as including a recently worn item

### Requirement: Preference profile
The system SHALL build a preference profile from stored ratings, scoring items, colors, categories, tags, formality levels and color pairings. Liked and worn ratings SHALL raise a preference, disliked ratings SHALL lower it, and older ratings SHALL count for less. The rule engine SHALL use the profile in scoring, and the profile SHALL be computed on the device.

#### Scenario: Repeated dislikes
- **WHEN** the user rejects outfits containing a particular orange top several times
- **THEN** later suggestions rank outfits with that top lower

#### Scenario: No ratings yet
- **WHEN** no ratings exist
- **THEN** the profile is neutral and has no effect on scoring

### Requirement: Profile summary for the AI
The system SHALL be able to produce a short summary of the preference profile for the AI that contains only attribute-level preferences such as liked and disliked colors, categories, tags and formality, and SHALL NOT include item names, notes, brands or photos.

#### Scenario: Summary content
- **WHEN** a summary is produced
- **THEN** it lists top liked and disliked attributes and contains no item names, notes, brands or photos

### Requirement: Rating history view
The system SHALL let the user view past ratings and worn outfits and delete a rating, after which the preference profile reflects the deletion.

#### Scenario: Delete rating
- **WHEN** the user deletes a disliked rating
- **THEN** the preference profile no longer includes it
