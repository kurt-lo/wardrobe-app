# closet-items Specification

## Purpose

Lets the owner keep an accurate catalog of everything in their closet, with photos and attributes, available entirely offline on the device.

## Requirements

### Requirement: Item attributes
The system SHALL store for each item: name, category, color, season, tags, brand, size, formality, status, notes and a photo. Name, category and color SHALL be required. Category SHALL be one of top, bottom, dress, outerwear, shoes or accessory. Status SHALL be one of active, in laundry, damaged or retired, and SHALL default to active.

#### Scenario: Save with required fields
- **WHEN** the user saves an item that has a name, category and color
- **THEN** the item is stored and appears in the closet

#### Scenario: Missing required field
- **WHEN** the user saves an item with no name, no category or no color
- **THEN** the item is not saved and the missing fields are identified to the user

#### Scenario: Optional fields blank
- **WHEN** the user saves an item with season, tags, brand, size, formality, notes and photo left empty
- **THEN** the item is stored with those fields empty

### Requirement: Damaged and retired are distinct
The system SHALL treat damaged and retired as separate statuses. A damaged item is expected to be repaired and SHALL stay in the closet, be listed under a damaged filter and be returnable to active. A retired item is no longer in use and SHALL be hidden from the default closet list. Neither SHALL appear in suggestions.

#### Scenario: Mark damaged
- **WHEN** the user marks an item damaged
- **THEN** it stays in the default closet list, appears under the damaged filter and is excluded from suggestions

#### Scenario: Mark retired
- **WHEN** the user marks an item retired
- **THEN** it is hidden from the default closet list, shown under the retired filter and excluded from suggestions

#### Scenario: Repair
- **WHEN** the user changes a damaged item back to active
- **THEN** the item is eligible for suggestions again

### Requirement: Weather tags
The system SHALL provide a fixed set of weather tags: waterproof, suede and warm. The user SHALL be able to set any of them on an item with one tap, alongside free-form tags. Weather rules SHALL read only these three tags. Matching SHALL be on the fixed identifiers, not on free text.

#### Scenario: Set weather tag
- **WHEN** the user selects waterproof on an item
- **THEN** the item carries the waterproof weather tag

#### Scenario: Free text does not count
- **WHEN** a user types a free-form tag "Waterproof jacket" on an item
- **THEN** the item does not carry the waterproof weather tag

### Requirement: Item photos
The system SHALL let the user attach a photo to an item by taking one with the camera or choosing one from the photo library. Photos SHALL be stored on the device and shown unmodified; the system SHALL NOT remove backgrounds or generate images.

#### Scenario: Take a photo
- **WHEN** the user grants camera access and takes a photo while editing an item
- **THEN** the photo is attached to the item

#### Scenario: Camera permission denied
- **WHEN** the user denies camera access
- **THEN** the user can still choose a photo from the library or save the item without a photo

### Requirement: Browse, search and filter
The system SHALL list all items and let the user search by name, brand and tags and filter by category, color, season, formality and status. Search SHALL stay visible above the list. The filters SHALL be collapsed behind one Filters control that shows how many filters are active, and the list SHALL start directly below the search and Filters controls. Browsing, searching and filtering SHALL work with no network connection.

#### Scenario: Filter by category
- **WHEN** the user filters by category shoes
- **THEN** only items in category shoes are listed

#### Scenario: Search offline
- **WHEN** the device has no network and the user searches by a tag
- **THEN** the matching items are listed

#### Scenario: Filters collapsed by default
- **WHEN** the user opens the Closet tab
- **THEN** the search field and the Filters control are visible, the filter groups are hidden and the first items are visible below them

#### Scenario: Active filter count
- **WHEN** the user has chosen the category shoes and the season summer
- **THEN** the Filters control shows that 2 filters are active, even while the filter groups are collapsed

#### Scenario: Clear filters
- **WHEN** the user opens the filters and chooses to clear them
- **THEN** every filter is removed, the count shows none active and the default closet list is shown

### Requirement: Edit, retire and delete items
The system SHALL let the user edit any attribute, change an item's status, and delete an item after confirmation. Deleting an item SHALL remove its photo from the device. History that references a deleted item SHALL remain readable.

#### Scenario: Change status
- **WHEN** the user marks an item in laundry
- **THEN** the item is excluded from outfit suggestions until it is marked active again

#### Scenario: Delete with confirmation
- **WHEN** the user confirms deletion of an item
- **THEN** the item and its photo are removed and past outfits that used it still display

### Requirement: Offline add and edit
The system SHALL allow adding and editing items with no network connection.

#### Scenario: Add item offline
- **WHEN** the device has no network and the user adds an item with a photo
- **THEN** the item is saved on the device

### Requirement: Owner identifier on records
The system SHALL store a user identifier on every record, set to a single fixed local user in v1.

#### Scenario: Record created
- **WHEN** any record is created
- **THEN** it carries the local user identifier
