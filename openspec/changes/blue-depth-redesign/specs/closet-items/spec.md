# Spec Delta

## MODIFIED Requirements

### Requirement: Item photos
The system SHALL let the user attach a photo to an item by taking one with the camera or choosing one from the photo library. Photos SHALL be stored on the device and shown unmodified, and a transparent background in a chosen photo SHALL be kept; the system SHALL NOT remove backgrounds or generate images.

#### Scenario: Take a photo
- **WHEN** the user grants camera access and takes a photo while editing an item
- **THEN** the photo is attached to the item

#### Scenario: Camera permission denied
- **WHEN** the user denies camera access
- **THEN** the user can still choose a photo from the library or save the item without a photo

#### Scenario: Transparent background kept
- **WHEN** the user chooses a photo whose background is transparent
- **THEN** the stored photo and its thumbnail are transparent in the same places

### Requirement: Browse, search and filter
The system SHALL list all items and let the user search by name, brand and tags and filter by category, color, season, formality and status. Search SHALL stay visible above the list. The category choices SHALL be visible in one row above the list. The other filters SHALL be collapsed behind one Filters control that shows how many filters are active, and the list SHALL start directly below these controls. Browsing, searching and filtering SHALL work with no network connection.

#### Scenario: Filter by category
- **WHEN** the user filters by category shoes
- **THEN** only items in category shoes are listed

#### Scenario: Search offline
- **WHEN** the device has no network and the user searches by a tag
- **THEN** the matching items are listed

#### Scenario: Filters collapsed by default
- **WHEN** the user opens the Closet tab
- **THEN** the search field, the category row and the Filters control are visible, the other filter groups are hidden and the first items are visible below them

#### Scenario: Active filter count
- **WHEN** the user has chosen the category shoes and the season summer
- **THEN** the Filters control shows that 2 filters are active, even while the filter groups are collapsed

#### Scenario: Clear filters
- **WHEN** the user opens the filters and chooses to clear them
- **THEN** every filter is removed, the count shows none active and the default closet list is shown

#### Scenario: Show all categories
- **WHEN** a category is chosen and the user taps All
- **THEN** the category filter is removed, the other filters stay and All is marked as chosen

## ADDED Requirements

### Requirement: Closet photo grid
The closet SHALL show items as cards in two columns, or one column at large text sizes. Each card SHALL show the item's photo, name, category and color, and its status when it is not active. An item without a photo SHALL keep the same card shape.

#### Scenario: Items in two columns
- **WHEN** the user opens the Closet tab at the default text size
- **THEN** items are shown two to a row with their photo, name, category and color

#### Scenario: Large text closet
- **WHEN** the system text size is 200%
- **THEN** the closet shows one item to a row with no clipped text

#### Scenario: Card without a photo
- **WHEN** an item has no photo
- **THEN** its card has the same shape and still shows its name, category and color

### Requirement: Cutout shown whole
A photo stored with a transparent background SHALL be shown whole on its card, with the card visible around the clothing. Any other photo SHALL fill the picture area of its card.

#### Scenario: Cutout on a card
- **WHEN** an item's photo has a transparent background
- **THEN** the whole photo is visible and the card shows through around the clothing

#### Scenario: Normal photo on a card
- **WHEN** an item's photo has no transparency
- **THEN** the photo fills the picture area of the card
