# Spec Delta

## MODIFIED Requirements

### Requirement: Outfit grid
The first three ready outfits SHALL be shown as a stack, and the others SHALL be shown below it as pictures in two columns, or one column at large text sizes. Each SHALL name its main clothes and have an accessible name listing every item. Opening one SHALL show it large with its names and actions.

#### Scenario: Open an outfit
- **WHEN** the user taps an outfit in the grid
- **THEN** it is shown large with every item named, and with the wear, favorite and reject actions

#### Scenario: Large text grid
- **WHEN** the system text size is 200%
- **THEN** the outfits are shown in one column

#### Scenario: Outfits split between stack and grid
- **WHEN** eight outfits are ready
- **THEN** the first three are in the stack, the other five are in the grid and none is shown twice

#### Scenario: Three outfits or fewer
- **WHEN** two outfits are ready
- **THEN** both are in the stack and no empty grid is shown

## ADDED Requirements

### Requirement: Outfit stack
The stack SHALL show one outfit in front and let the user bring the next or previous one forward by swiping sideways or with buttons. It SHALL show which outfit of how many is in front. Swiping SHALL only browse: it SHALL NOT reject, save or log an outfit. Scrolling the screen up and down SHALL still work when the touch starts on the stack.

#### Scenario: Swipe to the next outfit
- **WHEN** the user swipes the front outfit sideways
- **THEN** the next outfit comes to the front, its position is shown and no rating is recorded

#### Scenario: Browse without swiping
- **WHEN** the user cannot swipe or uses a screen reader
- **THEN** the Next and Previous outfit buttons do the same, and the outfit in front is announced

#### Scenario: Open the front outfit
- **WHEN** the user taps the outfit in front
- **THEN** that outfit is shown large

#### Scenario: Stack follows new suggestions
- **WHEN** the outfit in front is no longer among the ready outfits
- **THEN** the first ready outfit is in front

### Requirement: Items and reasons
An opened outfit SHALL separate its text into Items, shown first, and Why. Items SHALL list every item. Why SHALL state the weather and occasion the outfits were chosen for, whether something was worn recently, and the AI's note when there is one. It SHALL work without AI and without weather. The actions SHALL stay available with either one shown.

#### Scenario: Items first
- **WHEN** the user opens an outfit
- **THEN** Items is marked as chosen and every item is named

#### Scenario: Why this outfit
- **WHEN** the user chooses Why for an outfit chosen for work at 12 °C that includes a recently worn item
- **THEN** the weather, the occasion and the recent wear are stated

#### Scenario: Why without weather or AI
- **WHEN** no weather was available, no occasion is chosen and no AI key is set
- **THEN** Why says that weather was not used and that the outfit suits any occasion
