# Design

## Context

Greenfield repository (README only). Single user, device-only data, near-zero running cost. See proposal.md for motivation and scope, and the specs for behavior. Defaults settled during planning: export is a zip of one JSON file plus photos; the app targets the minimum OS versions of the chosen Expo SDK; both platforms are built, and store release is manual.

## Goals / Non-Goals

**Goals:**
- Offline-first app where the rule engine alone delivers every core feature.
- AI as a replaceable, capped, metadata-only enhancement.
- Pure, deterministic domain logic that is easy to test without the network or a device.

**Non-Goals:**
- Backend, accounts, sync, import, background removal, planner, calendar integration.

## Decisions

### Stack
Strict TypeScript, Expo with Expo Router, `expo-sqlite` for data, Zustand for UI state, `expo-secure-store` for the AI key, `expo-image-picker` and `expo-image-manipulator` for photos, `expo-location` for weather. Alternatives: React Navigation plus WatermelonDB (heavier than a single-user closet needs); AsyncStorage (no queries or migrations).

### Layers
`domain/` holds pure TypeScript with no React or Expo imports (rule engine, scoring, preference profile, recent-wear logic). `data/` holds SQLite repositories and migrations. `services/` holds weather, AI provider, export and secure storage behind interfaces. `app/` holds Expo Router screens and `components/` holds UI. Dependencies point inward only, so domain tests need no mocks of native modules.

### Data model
Tables: `items`, `outfits`, `outfit_items`, `ratings`, `settings`, `weather_cache`, `ai_usage`. Every row has a `user_id` (fixed local value in v1) and ids are UUIDs. Columns are snake_case. Ratings store the item ids, a JSON context snapshot (temperature, rain probability, occasion) and the date. Outfit history stores item snapshots (name, category, color) so deleted items still display. Schema changes use numbered, forward-only migrations run at startup.

### Rule engine
- **Slots:** outfit is (top + bottom or dress) + shoes, plus outerwear when required, plus up to two distinct accessory types. Candidates are generated per slot from eligible items (status active, season match) and combined.
- **Pruning:** to keep generation within 300 ms at 500 items, per-slot candidates are ranked by item-level score and only the top N (default 12) per slot are combined.
- **Formality:** ordered levels workout < casual < smart casual < formal. The occasion maps to a target level; items with no formality count as casual; items in one outfit may differ by at most one level.
- **Weather tags:** a fixed enum `waterproof | suede | warm` stored in a dedicated `weather_tags` column on items, separate from free-form `tags`, so rules never match free text. Photo analysis may suggest only these three values.
- **Weather rules:** named constants in one module (`COLD_MAX_C` = 10, `HOT_MIN_C` = 25, `RAIN_MIN_PERCENT` = 50). The two temperature constants are defaults; the user's overrides are stored in `settings` (in °C) and passed into the engine as a `WeatherThresholds` parameter, so the engine stays pure. At or below cold, outerwear is required. At or above hot, no outerwear and no warm item. Strictly between them, outerwear is optional and neither choice is penalized. Rain at or above the rain threshold prefers waterproof and excludes suede. Settings validation enforces cold < hot. No weather means the rules are skipped.
- **Color:** a fixed neutral set (black, white, gray, beige, navy, brown); other colors map to a hue so analogous (within 30°) and complementary (about 180°) pairs can be detected. Incompatible pairs add a penalty; three or more distinct non-neutral colors make the outfit invalid.
- **Scoring:** integer-weighted sum of formality fit, weather fit, color compatibility, recent-wear priority and preference profile. Weights are constants. Ties break on sorted item ids. No randomness, and "now" is passed in as a parameter, so output is reproducible.
- **Failure:** if any required slot has no candidate, the result is a typed `no_valid_outfit` value naming the missing category, which the UI renders.

### Item status
`status` is an enum: `active`, `in_laundry`, `damaged`, `retired`. Only `active` is eligible for suggestions. `damaged` and `retired` stay separate because they differ in the closet UI: damaged items remain in the default list with a filter and can return to active, while retired items are hidden from the default list.

### AI timing
The UI renders the rule engine result first. The AI request runs with a 5 second timeout through an `AbortController`; on success the order is replaced, on timeout or error the rule order stays and a notice is shown. User actions never wait on the request.

### Recent wear
Recent-wear is a score penalty that grows the more recently an item was worn, applied inside the scorer. Hard exclusion is not applied by a filter; it follows from the penalty plus a slot rule: a recently worn item is dropped from a slot only when at least one non-recent candidate remains. This gives "lower priority, exclude only when alternatives exist" without a second code path.

### Preference profile
Computed on device from `ratings`. Each rating adds a signed weight (liked +1, worn +1, disliked −1.5) to the item, its color, category, tags, formality and each color pair, decayed by age with a 60-day half-life. The result is a map of attribute to score, cached and recomputed when ratings change. Scoring reads the map. The AI summary is the top few positive and negative attributes rendered as short text and never includes names, notes, brands or photos.

### AI provider interface
A single `AiProvider` interface with `rankOutfits(candidates, context, profileSummary)` and `analyzePhoto(image)`. A first implementation targets one free-tier provider; adding another means implementing the interface. Free-tier data may be used for provider training, so ranking requests carry metadata only. `ai-service` enforces the daily cap using the `ai_usage` table, validates AI output against the candidate set, and falls back to the rule engine on any error, timeout or cap. The user's key is read from secure storage per call and never stored in SQLite, logs or exports.

### Weather
Open-Meteo forecast and geocoding, no key. Location permission denied sends the user to a city search. The last result is stored in `weather_cache` with a timestamp and used offline when under 6 hours old.

### Export
A zip with `data.json` (format version, user id, all tables except the key and caches) and a `photos/` folder, written to a temp file and shared with the system share sheet. Reminders are computed from `last_export_at` and a data-changed marker, and shown in-app so no notification permission is needed.

### Photos
Photos are copied into app storage, downscaled to 1600 px, with 300 px thumbnails for lists.

### Engineering standards
- **Naming:** kebab-case file names (`closet-item-card.tsx`), PascalCase components and types, camelCase variables and functions, snake_case database columns, UPPER_SNAKE_CASE constants.
- **Testing:** Jest and React Native Testing Library for units and components; fixture-based tests for the rule engine; the AI provider and weather service are mocked in all tests, so tests never use the network. Every spec scenario maps to at least one named test, with the scenario name in the test title. Every bug fix starts with a failing test. Coverage gates: 90% on `domain/`, 80% on `services/` and `data/`. Maestro end-to-end flows are added after the core features work. The 55 fps list-scrolling target is not automated: it is a manual check on a physical reference device in the release checklist, with the result recorded.
- **Quality gates:** TypeScript strict, ESLint and Prettier, no `any` without a comment.
- **CI/CD:** GitHub Actions runs typecheck, lint and tests with coverage on every pull request and blocks merging on failure. EAS Build runs on version tags. Store submission is manual.

## Risks / Trade-offs

- [Free-tier AI limits or terms change] → Provider interface and daily cap; the app is fully usable without AI.
- [Color rules feel too simple] → Weights and thresholds are constants in one module and the preference profile adapts scoring over time.
- [Device loss means data loss, as there is no backup] → Manual export plus reminders; cloud backup is a later change.
- [Candidate pruning could miss a good outfit] → Pruning uses item-level scores and a tested N; N is tunable.
- [User-supplied AI key is sensitive] → Secure storage only, excluded from exports and logs.
- [Photo analysis sends a photo to a third party] → Explicit tap, first-use notice, manual fallback.
