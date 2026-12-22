# Spec Delta

## MODIFIED Requirements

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
