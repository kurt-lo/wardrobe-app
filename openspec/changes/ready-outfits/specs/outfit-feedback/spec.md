## MODIFIED Requirements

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
