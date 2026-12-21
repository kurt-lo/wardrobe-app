# weather-context Specification

## Purpose

Supplies the current weather to outfit suggestions from the device location or a manually chosen city, with defined behavior when permission or network is missing.

## Requirements

### Requirement: Weather from device location
The system SHALL, with the user's permission, obtain current temperature and rain probability for the device location from Open-Meteo, which needs no key.

#### Scenario: Location granted
- **WHEN** the user grants location permission and the device is online
- **THEN** current weather for the device location is used for suggestions

### Requirement: Manual city entry
When location permission is denied, the system SHALL let the user search for and select a city, and SHALL use that city's weather. The chosen city SHALL be remembered and changeable in settings.

#### Scenario: Location denied
- **WHEN** the user denies location permission
- **THEN** the user is asked to enter a city and weather for that city is used

#### Scenario: Change city
- **WHEN** the user selects a different city in settings
- **THEN** later suggestions use the new city's weather

### Requirement: Cached weather offline
The system SHALL keep the last successful weather result with its time. When offline it SHALL use the cached result if it is under 6 hours old, and otherwise treat weather as unavailable and say so.

#### Scenario: Recent cache
- **WHEN** the device is offline and the cache is 2 hours old
- **THEN** the cached weather is used and its age is shown

#### Scenario: Stale cache
- **WHEN** the device is offline and the cache is 10 hours old
- **THEN** weather rules are skipped and the user is told weather is unavailable

### Requirement: Only coordinates leave the device
Weather and city requests SHALL send only the coordinates or city search text needed, and SHALL NOT send closet data.

#### Scenario: Request contents
- **WHEN** a weather request is made
- **THEN** it contains location coordinates or a city name and nothing from the closet
