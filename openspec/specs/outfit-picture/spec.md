# outfit-picture Specification

## Purpose

Defines how an outfit is shown as one combined picture made from the owner's own clothing photos, and what appears when a photo is missing.

## Requirements

### Requirement: Outfit shown as one picture
The system SHALL show a suggested outfit as one combined picture made from the photos of its items, with every item appearing exactly once. The item names SHALL remain readable as text. The picture SHALL be built on the device, and no photo SHALL be sent anywhere to make it.

#### Scenario: Combined outfit picture
- **WHEN** a suggested outfit has a top, a bottom and shoes with photos
- **THEN** one picture shows all three photos together, and the names are listed below it

#### Scenario: Actions under the picture
- **WHEN** a suggested outfit is shown with a picture
- **THEN** the wear, favorite and reject actions come directly after the picture, before the names

#### Scenario: Picture with a cap
- **WHEN** the outfit also has an accessory
- **THEN** the picture includes the accessory, placed above the shoes

#### Scenario: Picture of a dress outfit
- **WHEN** the outfit has a dress instead of a top and bottom
- **THEN** the dress fills one side of the picture

#### Scenario: Picture follows the suggestion
- **WHEN** the user rejects an outfit and opens the one that replaced it
- **THEN** the picture shows the items of the new outfit

### Requirement: Outfit picture without photos
The system SHALL keep the place of an item whose photo is missing or cannot be read and show its name there. When no item of the outfit has a photo, the system SHALL show only the text.

#### Scenario: Item without a photo
- **WHEN** one item of the outfit has no photo
- **THEN** its place in the picture shows its name, and the other photos still show

#### Scenario: Photo cannot be read
- **WHEN** the photo file of an item fails to load
- **THEN** its place in the picture shows its name

#### Scenario: No photos at all
- **WHEN** no item of the outfit has a photo
- **THEN** no picture is shown and the item names are still listed

### Requirement: Pictures in Favorites and History
The system SHALL show each outfit in Favorites and History with its combined picture, using the photos currently in the closet. The names, details and actions SHALL remain. An item that was deleted from the closet SHALL show its name in its place.

#### Scenario: Picture in Favorites
- **WHEN** the user opens Favorites with a saved outfit whose items have photos
- **THEN** the outfit's picture is shown beside its names

#### Scenario: Picture in History
- **WHEN** the user opens History with a worn or rejected outfit whose items have photos
- **THEN** the outfit's picture is shown beside its date and names

#### Scenario: Deleted item in a saved outfit
- **WHEN** an item of a saved outfit has been deleted from the closet
- **THEN** its place in the picture shows its name, and the other photos still show

### Requirement: Outfit picture for screen readers
The system SHALL present the picture to screen readers as one image whose description names every item in it.

#### Scenario: Picture described
- **WHEN** a screen reader reaches the picture
- **THEN** it hears one description that names each item
