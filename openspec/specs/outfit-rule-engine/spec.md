# outfit-rule-engine Specification

## Purpose

Defines the deterministic, offline rule engine that builds and scores outfits from the closet. It is the baseline suggestion path and works with no network and no AI.

## Requirements

### Requirement: Outfit slots
The system SHALL build each outfit from slots. A valid outfit SHALL contain either one top and one bottom, or one dress, plus one pair of shoes. Outerwear SHALL be required when the weather rules call for it and optional otherwise. Accessories SHALL be optional, at most two, and never duplicate a type.

#### Scenario: Standard outfit
- **WHEN** the closet has active items for top, bottom and shoes
- **THEN** a suggested outfit contains one of each

#### Scenario: Dress outfit
- **WHEN** a dress and shoes are chosen
- **THEN** no top or bottom is added

### Requirement: Only eligible items
The system SHALL consider only items with status active. It SHALL consider an item whose season is empty eligible in every season.

#### Scenario: Item in laundry
- **WHEN** an item has status in laundry
- **THEN** it does not appear in any suggestion

#### Scenario: Damaged or retired item
- **WHEN** an item has status damaged or retired
- **THEN** it does not appear in any suggestion

### Requirement: Formality matching
The system SHALL order formality as workout, casual, smart casual, formal. When the user selects an occasion, items SHALL match that occasion's formality, and the items in one outfit SHALL differ by at most one formality level. Items with no formality SHALL be treated as casual.

#### Scenario: Formal occasion
- **WHEN** the user selects a formal occasion
- **THEN** no item in the outfit is casual or workout

#### Scenario: Mixed levels
- **WHEN** an outfit would combine a formal top with a workout bottom
- **THEN** that combination is rejected as invalid

### Requirement: Cold weather rules
At or below the cold threshold (default 10 °C) the system SHALL require outerwear in every outfit.

#### Scenario: Cold day requires outerwear
- **WHEN** the temperature is 5 °C
- **THEN** every suggested outfit includes outerwear

### Requirement: Hot weather rules
At or above the hot threshold (default 25 °C) the system SHALL exclude outerwear and items with the warm weather tag.

#### Scenario: Hot day excludes outerwear
- **WHEN** the temperature is 30 °C
- **THEN** no suggested outfit includes outerwear

#### Scenario: Hot day excludes warm items
- **WHEN** the temperature is 30 °C and an item has the warm tag
- **THEN** no suggested outfit includes that item

### Requirement: Rain rules
At or above the rain threshold (50% probability) the system SHALL prefer items with the waterproof tag and exclude items with the suede tag. Weather rules SHALL read only the fixed weather tags.

#### Scenario: Rain prefers waterproof
- **WHEN** rain probability is 70% and equally scored outfits exist with and without a waterproof item
- **THEN** the outfit with the waterproof item ranks higher

#### Scenario: Rain excludes suede
- **WHEN** rain probability is 70% and an item has the suede tag
- **THEN** no suggested outfit includes that item

#### Scenario: Dry weather ignores rain rules
- **WHEN** rain probability is 20%
- **THEN** suede items are eligible and waterproof items get no preference

### Requirement: Missing weather
When no weather is available the system SHALL skip all weather rules and tell the user weather was not used.

#### Scenario: No weather data
- **WHEN** no current or cached weather exists
- **THEN** outfits are suggested without weather rules and the user is told weather was not used

### Requirement: Optional outerwear in mild weather
When the temperature is above the cold threshold and below the hot threshold, outerwear SHALL be optional: the system SHALL allow outfits with or without it and SHALL NOT penalize either choice for weather.

#### Scenario: Mild day
- **WHEN** the temperature is 18 °C with the default thresholds
- **THEN** suggestions may include outerwear and may omit it, and no outfit is invalid for lacking it

#### Scenario: Boundary values
- **WHEN** the temperature equals the cold threshold, or equals the hot threshold
- **THEN** the cold rule applies at the cold threshold and the hot rule applies at the hot threshold

### Requirement: Configurable temperature thresholds
The cold and hot thresholds SHALL be named constants with defaults of 10 °C and 25 °C, and the user SHALL be able to change both in settings and reset them to the defaults. The cold threshold SHALL always be lower than the hot threshold, and the app SHALL refuse a change that breaks this. Settings SHALL respect the device's temperature unit while storing degrees Celsius.

#### Scenario: Change cold threshold
- **WHEN** the user sets the cold threshold to 15 °C and the temperature is 14 °C
- **THEN** every suggested outfit includes outerwear

#### Scenario: Invalid thresholds
- **WHEN** the user sets the cold threshold equal to or above the hot threshold
- **THEN** the change is rejected with an explanation and the previous values remain

#### Scenario: Reset
- **WHEN** the user resets thresholds
- **THEN** the cold and hot thresholds return to 10 °C and 25 °C

### Requirement: Color compatibility
The system SHALL classify colors as neutral (black, white, gray, beige, navy, brown) or non-neutral. Neutrals SHALL be compatible with every color. Two non-neutral colors SHALL be compatible only if they are the same, analogous or complementary on the color wheel. An outfit with an incompatible pair SHALL receive a score penalty, and an outfit with three or more distinct non-neutral colors SHALL be invalid.

#### Scenario: Neutral with bright
- **WHEN** a black bottom is paired with a red top
- **THEN** no color penalty applies

#### Scenario: Clashing pair
- **WHEN** a red top is paired with a green bottom
- **THEN** the outfit receives the color penalty

### Requirement: Deterministic scoring
The system SHALL score each valid outfit as a weighted sum of formality fit, weather fit, color compatibility, recent-wear priority and preference profile, using fixed weights. Identical inputs (closet, weather, occasion, history, ratings, current date) SHALL always produce the same ordered result. Ties SHALL be broken by item identifier, and no random choice SHALL be used.

#### Scenario: Same inputs
- **WHEN** suggestions are requested twice with identical inputs
- **THEN** both results contain the same outfits in the same order

#### Scenario: Reject and regenerate
- **WHEN** the user rejects the top outfit
- **THEN** the next result is the next-highest scoring outfit that has not been rejected

### Requirement: No valid outfit
When no valid outfit exists, the system SHALL tell the user which category is missing or blocked, naming it, for example shoes or outerwear, instead of returning an empty result.

#### Scenario: No shoes
- **WHEN** the closet has no active shoes
- **THEN** the message states that no shoes are available

#### Scenario: Cold day without outerwear
- **WHEN** the temperature is below 10 °C and no active outerwear exists
- **THEN** the message names outerwear as the missing category

### Requirement: Offline operation
The rule engine SHALL produce suggestions with no network connection and SHALL NOT depend on the AI provider.

#### Scenario: Airplane mode
- **WHEN** the device has no network
- **THEN** outfit suggestions are still produced from the closet and any cached weather
