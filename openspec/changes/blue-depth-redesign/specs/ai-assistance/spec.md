# Spec Delta

## ADDED Requirements

### Requirement: Analysis of photos with a transparent background
Photo analysis SHALL work for photos with a transparent background and SHALL tell the provider the photo's actual image format. The same limits SHALL apply as for any photo: it is sent only when the user taps Analyze photo, after the first-use notice, and no other photo or item detail is sent with it.

#### Scenario: Analyze a cutout
- **WHEN** the user taps Analyze photo for a photo with a transparent background
- **THEN** that photo alone is sent with its actual format and the suggested values prefill the fields

#### Scenario: Cutout not sent by itself
- **WHEN** the user chooses a photo with a transparent background and does not tap Analyze photo
- **THEN** nothing is sent to the AI
