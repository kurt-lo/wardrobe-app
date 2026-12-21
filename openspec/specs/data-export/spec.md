# data-export Specification

## Purpose

Gives the owner a way to take a complete copy of their data off the device, and reminds them to do so because v1 has no cloud backup.

## Requirements

### Requirement: Manual export
The system SHALL let the user export all items, outfits, ratings, wear history and settings as a single archive containing a JSON file and the photos, and hand it to the platform share sheet. The archive SHALL NOT contain the AI key.

#### Scenario: Export
- **WHEN** the user taps Export
- **THEN** an archive with a JSON file and all photos is created and the share sheet opens

#### Scenario: Key excluded
- **WHEN** an export is created while an AI key is stored
- **THEN** the archive does not contain the key

### Requirement: Export format versioning
The export JSON SHALL include a format version and the owner identifier so future versions can import it.

#### Scenario: Version present
- **WHEN** an export is inspected
- **THEN** it states its format version

### Requirement: Export reminders
The system SHALL show an in-app reminder to export when the data changed since the last export and the last export was more than 30 days ago, or when there has never been an export and at least 10 items exist. The user SHALL be able to dismiss it, and it SHALL NOT appear again for 7 days. The reminder SHALL NOT use system notifications.

#### Scenario: Reminder due
- **WHEN** the last export was 45 days ago and data has changed since
- **THEN** a reminder to export is shown

#### Scenario: Dismissed
- **WHEN** the user dismisses the reminder
- **THEN** it does not reappear for 7 days

#### Scenario: No changes
- **WHEN** nothing changed since the last export
- **THEN** no reminder is shown

### Requirement: Import is out of scope
The system SHALL NOT provide import in v1.

#### Scenario: Settings
- **WHEN** the user opens settings
- **THEN** there is no import option
