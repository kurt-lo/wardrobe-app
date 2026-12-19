# Wardrobe app

Personal, single-user iOS and Android wardrobe app built with React Native and Expo. It catalogs the closet and suggests outfits with an offline rule engine, plus optional cloud AI. Planning lives in `openspec/`; read the active change before building.

## Stack and layout

Strict TypeScript, Expo Router, `expo-sqlite`, Zustand, `expo-secure-store`.

- `domain/`: pure TypeScript (rule engine, scoring, preference profile). No React or Expo imports.
- `data/`: SQLite repositories and numbered forward-only migrations.
- `services/`: weather, AI provider, export and secure storage behind interfaces.
- `app/` and `components/`: screens and UI.

Dependencies point inward only: UI to services and data to domain.

## Naming

- Files: kebab-case, for example `closet-item-card.tsx`.
- Components and types: PascalCase. Variables and functions: camelCase.
- Constants: UPPER_SNAKE_CASE. Database columns: snake_case.

## Testing

- Jest and React Native Testing Library; fixture-based tests for the rule engine.
- Mock the AI provider and the weather service in every test. Tests never use the network.
- Every spec scenario maps to at least one test, with the scenario name in its title.
- A bug fix starts with a failing test.
- Coverage: 90% on `domain/`, 80% on `services/` and `data/`.
- Maestro end-to-end flows are added after the core features work.
- The 55 fps list-scrolling target is a manual device check in the release checklist, not an automated test.

## CI/CD

GitHub Actions runs typecheck, lint and tests with coverage on every pull request; failures block merging. EAS Build runs on version tags. Store submission is manual.

## Privacy rules

- AI requests carry item metadata only (category, color, season, tags, formality). Never photos, names, notes or brands.
- A photo is sent to the AI only when the user taps Analyze photo, after the first-use third-party notice.
- The AI key lives in secure storage only. Never put it in SQLite, logs or exports.
- Every record carries a `user_id`.
