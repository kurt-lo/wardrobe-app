# Spec Delta

## ADDED Requirements

### Requirement: Readable text on colored shapes and gradients
Text placed over the colored background shape or on a gradient control SHALL meet a contrast of 4.5:1 against every color of that shape or gradient, in both appearances. A brighter shape MAY be used only where no text is placed directly on it.

#### Scenario: Text over the background shape
- **WHEN** any text color used directly on the background is measured at each color of the background shape, in light and in dark
- **THEN** the contrast is at least 4.5:1

#### Scenario: Text on a gradient button
- **WHEN** the label of a filled button is measured at each color of its gradient
- **THEN** the contrast is at least 4.5:1

### Requirement: Controls stand out from their surface
Inputs and unselected choices SHALL have an outline of at least 3:1 against the surface behind them, so that they are recognizable without relying on shadows.

#### Scenario: Outline without shadows
- **WHEN** an input or an unselected chip is measured on the background, the background shape and a card, in light and in dark
- **THEN** its outline has a contrast of at least 3:1
