# Proposal

## Why

Choosing what to wear from a full closet is repetitive, and nothing connects what the owner actually has with the weather, the occasion and what they wore recently. This change builds a personal, offline-first iOS and Android wardrobe app that catalogs the closet and suggests outfits from owned items. It must run at near-zero cost and keep personal photos on the device.

## What Changes

- New React Native (Expo) app for iOS and Android, single user, no accounts or login.
- Closet catalog: items with a photo, required name, category and color, plus season, tags, brand, size, formality, status and notes. Works fully offline.
- Deterministic offline rule engine that builds outfits from slots, formality, weather rules, color compatibility and scoring. It is the baseline and works with no network or AI.
- Outfit feedback: save favorites, log as worn, reject and regenerate. Ratings (liked, disliked, worn) are stored with items, context and date.
- Preference profile derived from ratings, used by the rule engine and summarized (metadata only) for the AI.
- Recent wear lowers an item's priority and excludes it only when alternatives exist.
- Optional cloud AI behind a swappable provider interface: ranks and explains candidate outfits, and analyzes a photo on explicit request. The user supplies their own API key, kept in secure storage. A configurable daily call cap applies, and the app falls back to the rule engine when the cap is reached or the AI is unavailable.
- Weather from Open-Meteo using device location, with manual city entry when location is denied and a cached fallback when offline.
- Manual data export (JSON plus photos) and periodic in-app reminders to export.
- Performance and accessibility targets.
- Engineering standards: strict TypeScript, naming, testing with coverage targets, and CI/CD (see design.md).
- Every record carries a `user_id` so multi-user can be added later.

Out of scope for v1: accounts and login, social features and sharing, shopping suggestions, virtual try-on and AI-generated images, background removal and cut-outs, cloud backup and sync, payments and subscriptions, calendar integration, multi-user support, and an outfit planner for future days.

## Capabilities

### New Capabilities
- `closet-items`: Create, edit, browse, search and filter closet items with photos and attributes, fully offline.
- `outfit-rule-engine`: Deterministic offline outfit generation from slots, formality, weather rules, color compatibility and scoring, including the no-valid-outfit result.
- `outfit-feedback`: Favorites, wear logging, reject and regenerate, ratings with context, recent-wear priority, and the preference profile.
- `ai-assistance`: Optional AI outfit ranking and photo analysis behind a provider interface, with user-supplied key, daily cap, privacy notice and fallback.
- `weather-context`: Current weather from device location or a manually chosen city, with cached offline behavior.
- `data-export`: Manual export of all closet data and photos, and export reminders.
- `app-quality`: Performance and accessibility targets the app must meet.

### Modified Capabilities
<!-- None: the project has no existing specs. -->

## Impact

- New Expo app: routing, local SQLite database, secure storage for the AI key, camera and photo library, optional location permission.
- External services, all optional: Open-Meteo (forecast and city lookup, no key) and one user-chosen AI provider on a free tier.
- Tooling: GitHub Actions for CI and EAS Build for releases, with store submission done by hand.
- No backend and no recurring cost.
