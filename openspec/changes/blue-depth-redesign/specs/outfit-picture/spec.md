# Spec Delta

## ADDED Requirements

### Requirement: Cutouts in the outfit picture
The outfit picture SHALL show clothing with a transparent background whole within its place, and SHALL accept outfits that mix such photos with normal ones. Every item SHALL still appear exactly once, with no item covering another.

#### Scenario: Outfit of cutouts
- **WHEN** every item of an outfit has a photo with a transparent background
- **THEN** each piece of clothing is shown whole, once, on one shared background

#### Scenario: Cutouts mixed with normal photos
- **WHEN** an outfit has a cutout top and shoes with a normal photo
- **THEN** the top is shown whole and the shoes' photo fills its own place
