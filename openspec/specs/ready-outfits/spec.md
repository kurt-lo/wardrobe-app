# ready-outfits Specification

## Purpose

Defines the outfits that are prepared for the owner without asking, how varied they are, and how the owner filters, opens and refreshes them.

## Requirements

### Requirement: Outfits ready without asking
The system SHALL open on the Today tab and SHALL prepare up to 10 outfits there without the user asking. It SHALL prepare them again on a new day, when they are more than 3 hours old, and when the closet changes. Automatic preparation SHALL NOT make an AI request.

#### Scenario: Outfits ready on opening
- **WHEN** the user opens the app with a closet that can make outfits
- **THEN** Today shows the outfits without any tap

#### Scenario: Closet changed
- **WHEN** an item in a shown outfit is deleted or marked in laundry
- **THEN** the outfits no longer contain it

#### Scenario: New day
- **WHEN** the user returns to the app on another day
- **THEN** the outfits are prepared again with current weather

#### Scenario: No automatic AI request
- **WHEN** an AI key is saved and outfits are prepared automatically or filtered
- **THEN** no AI request is made until the user taps Refresh outfits

#### Scenario: Empty closet
- **WHEN** the closet cannot make an outfit
- **THEN** the missing category is named, and the user is not asked for their location

### Requirement: Varied outfits
Each ready outfit SHALL have a different pairing of top and bottom, or a different dress. One top, bottom or dress SHALL appear in at most two outfits while other pairings are left.

#### Scenario: No near copies
- **WHEN** the closet has one dress and several pairs of shoes that go with it
- **THEN** the dress appears in one outfit

#### Scenario: Clothes spread out
- **WHEN** the closet has more tops and bottoms than are needed
- **THEN** no top or bottom appears in more than two outfits

#### Scenario: Small closet
- **WHEN** only a few pairings are possible
- **THEN** all of them are shown, even if a top or bottom appears more than twice

### Requirement: Filter outfits by occasion
The system SHALL offer Workout, Casual, Work and Formal as filters on Today. Choosing one SHALL show outfits for it at once, and choosing it again SHALL show outfits for any occasion.

#### Scenario: Filter by occasion
- **WHEN** the user taps Work
- **THEN** the grid shows only outfits that suit work, without another tap

### Requirement: Outfit grid
The ready outfits SHALL be shown as pictures in two columns, or one column at large text sizes. Each SHALL name its main clothes and have an accessible name listing every item. Opening one SHALL show it large with its names and actions.

#### Scenario: Open an outfit
- **WHEN** the user taps an outfit in the grid
- **THEN** it is shown large with every item named, and with the wear, favorite and reject actions

#### Scenario: Large text grid
- **WHEN** the system text size is 200%
- **THEN** the outfits are shown in one column
