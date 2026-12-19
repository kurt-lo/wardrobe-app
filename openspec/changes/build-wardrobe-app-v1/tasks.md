# Tasks

## 1. Project setup and CI

- [ ] 1.1 Create the Expo TypeScript app with Expo Router and the `app/`, `components/`, `domain/`, `data/`, `services/` layout; verify `npx expo start` launches and a placeholder screen renders
- [ ] 1.2 Enable TypeScript strict, ESLint (with a kebab-case file name rule) and Prettier; verify `npm run typecheck` and `npm run lint` pass
- [ ] 1.3 Set up Jest and React Native Testing Library with coverage thresholds (90% `domain/`, 80% `services/` and `data/`); verify `npm test -- --coverage` runs and fails when a threshold is not met
- [ ] 1.4 Add a GitHub Actions workflow running typecheck, lint and tests with coverage on every pull request; verify it runs green on a test branch
- [ ] 1.5 Add `eas.json` and an EAS Build workflow triggered by version tags, with manual store submission documented in README; verify a preview build starts

## 2. Data layer

- [ ] 2.1 Implement the SQLite schema and numbered forward-only migrations for items, outfits, outfit items, ratings, settings, weather cache and AI usage, each with `user_id`; verify migration tests create the schema from empty and upgrade from a prior version
- [ ] 2.2 Implement item, outfit, rating and settings repositories; verify repository tests cover create, read, update, delete and that outfit history survives item deletion
- [ ] 2.3 Add a test per "Owner identifier on records" scenario; verify they pass

## 3. Closet items

- [ ] 3.1 Implement the item form with required name, category and color and optional season, tags, brand, size, formality, status (active, in laundry, damaged, retired) and notes; verify tests for the "Item attributes" scenarios pass
- [ ] 3.2 Implement the fixed weather tags (waterproof, suede, warm) as a separate selector and column; verify tests for the "Weather tags" scenarios pass
- [ ] 3.3 Implement the damaged and retired behavior (filters, default list visibility, return to active); verify tests for the "Damaged and retired are distinct" scenarios pass
- [ ] 3.4 Implement photo capture and library picking with permission-denied handling, 1600 px downscale and 300 px thumbnails; verify tests for the "Item photos" and "Photo storage size" scenarios pass
- [ ] 3.5 Implement the closet list with search and filters, thumbnails and offline operation; verify tests for the "Browse, search and filter" and "Offline add and edit" scenarios pass
- [ ] 3.6 Implement edit, status change and confirmed delete that removes the photo; verify tests for the "Edit, retire and delete items" scenarios pass

## 4. Rule engine

- [ ] 4.1 Implement slot generation, eligibility and per-slot pruning in `domain/`; verify fixture tests for the "Outfit slots" and "Only eligible items" scenarios pass
- [ ] 4.2 Implement formality ordering and occasion matching; verify tests for the "Formality matching" scenarios pass
- [ ] 4.3 Implement weather rules with named constants in one module and an injected `WeatherThresholds` parameter; verify one test per weather scenario passes in "Cold weather rules", "Hot weather rules", "Rain rules" and "Missing weather" (cold, hot, warm item, rain waterproof, rain suede, dry, no weather data)
- [ ] 4.4 Implement optional outerwear between the cold and hot thresholds and the threshold boundaries; verify tests for the "Optional outerwear in mild weather" scenarios pass
- [ ] 4.5 Implement threshold settings with validation (cold below hot) and reset, storing °C; verify tests for the "Configurable temperature thresholds" scenarios pass
- [ ] 4.6 Implement color classification and compatibility; verify tests for the "Color compatibility" scenarios pass
- [ ] 4.7 Implement deterministic scoring with fixed weights, id tie-break and an injected date; verify tests for the "Deterministic scoring" scenarios pass, including identical results on repeated runs
- [ ] 4.8 Implement the `no_valid_outfit` result naming the missing category; verify tests for the "No valid outfit" scenarios pass
- [ ] 4.9 Verify a performance test returns suggestions within 300 ms for 500 active items and that the engine runs with no network, covering the "Offline operation" and "Suggestion speed" scenarios

## 5. Outfit feedback and preference profile

- [ ] 5.1 Implement favorite, log worn and reject actions and the outfit screen; verify tests for the "Outfit actions" scenarios pass
- [ ] 5.2 Implement rating storage with weather and occasion context and the history view with delete; verify tests for the "Ratings with context" and "Rating history view" scenarios pass
- [ ] 5.3 Implement recent-wear priority with a configurable window (default 3 days) that excludes items only when alternatives exist; verify tests for the "Recent wear lowers priority" scenarios pass
- [ ] 5.4 Implement the preference profile with time decay and wire it into scoring; verify tests for the "Preference profile" scenarios pass
- [ ] 5.5 Implement the profile summary for the AI with no names, notes, brands or photos; verify a test asserts the summary contains none of them

## 6. Weather

- [ ] 6.1 Implement the Open-Meteo weather service behind an interface with device location and a mocked client in tests; verify tests for "Weather from device location" and "Only coordinates leave the device" pass
- [ ] 6.2 Implement manual city search and persistence when location is denied, and the settings city change; verify tests for the "Manual city entry" scenarios pass
- [ ] 6.3 Implement the weather cache with a 6-hour offline limit and age display; verify tests for the "Cached weather offline" scenarios pass

## 7. AI assistance

- [ ] 7.1 Implement the `AiProvider` interface, a first free-tier provider and a mock provider for tests; verify a test swaps providers without changing other code
- [ ] 7.2 Implement the settings screen entry, storage and removal of the AI key in secure storage; verify tests for the "User-supplied AI key" scenarios pass and the key is absent from logs
- [ ] 7.3 Implement the AI ranking flow with metadata-only requests, candidate-set validation and rule-engine fallback on error or timeout; verify tests for "AI outfit ranking", "Fallback on failure" and "AI is optional" pass
- [ ] 7.4 Implement the daily call cap (default 10, configurable, local-day reset); verify tests for the "Daily call cap" scenarios pass
- [ ] 7.5 Implement Analyze photo with the first-use third-party notice, manual skip, editable prefill, suggested weather tags limited to the fixed set, and the offline disabled state; verify tests for "Photo analysis on request" and "Photo analysis needs internet" pass
- [ ] 7.6 Implement the 5 second AI timeout that keeps the rule engine result and never blocks user actions; verify tests for the "AI suggestion path timing" scenarios pass with a mocked slow provider

## 8. Export

- [ ] 8.1 Implement the zip export with versioned JSON and photos, excluding the AI key, and the share sheet; verify tests for "Manual export" and "Export format versioning" pass
- [ ] 8.2 Implement the in-app export reminder with the 30-day, 10-item and 7-day dismissal rules; verify tests for the "Export reminders" scenarios pass
- [ ] 8.3 Confirm settings contain no import option; verify the "Import is out of scope" test passes

## 9. Quality targets

- [ ] 9.1 Add accessible labels, minimum touch targets, contrast and 200% text scaling support to all screens; verify tests for "Screen reader support", "Touch targets and contrast" and "Text scaling and color independence" pass
- [ ] 9.2 Support reduced motion and light and dark appearance; verify the "Motion and appearance settings" test passes
- [ ] 9.3 Measure cold start (2 s with 500 items) on a mid-range device; verify the measurement is recorded in docs/performance.md
- [ ] 9.4 Write a release checklist with a manual 55 fps scroll check (1000 items, physical reference device) and run it once; verify the result is recorded in docs/performance.md

## 10. Integration and release

- [ ] 10.1 Add Maestro flows for adding an item, generating and rating an outfit, and exporting; verify the flows pass on an iOS simulator and an Android emulator
- [ ] 10.2 Verify end to end with the network off that the closet, rule-based outfits and wear logging all work, and with the AI cap reached that the app falls back to the rule engine
- [ ] 10.3 Document development setup, naming, testing rules and the manual release process in README; verify the documented commands run as written

## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
