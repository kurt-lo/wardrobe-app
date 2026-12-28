# wardrobe-app

A personal, single-user wardrobe app for iOS and Android, built with React Native and Expo. It
catalogs your closet and suggests outfits with an offline rule engine. Optional cloud AI can rank
the suggestions and describe a photo, but the app is fully usable without it and without a network.

Planning lives in `openspec/`. Read the active change (`openspec/changes/`) before building. The
current behavior of each capability is in `openspec/specs/`, and the finished first build is in
`openspec/changes/archive/`.

## Development setup

You need Node.js 24 (see `.nvmrc`; `nvm use` picks it up) and npm.

```bash
npm ci              # install exactly what package-lock.json says
npm start           # start the Expo dev server, then press i (iOS) or a (Android)
```

Running on a simulator or emulator needs Xcode (macOS only) or Android Studio. The camera,
location, secure storage and share sheet need a real device or a simulator that provides them.

**Running on a phone without a native build:** install Expo Go on the phone, run `npm start`, and
open the project in Expo Go (on Android with a USB cable: `npx expo start --android`). This runs
the app in development mode, which is fine for trying features but not for performance numbers.

**Windows:** `npx expo run:android` (a local native build) can fail with `Filename longer than 260
characters` in the C++ step, because the React Native libraries create very long file paths. Moving
the project to a shorter folder does not save enough. Build on macOS or Linux, or use EAS Build
(`npx eas-cli build --platform android --profile preview`), and install the resulting APK.

Useful scripts:

| Command                  | What it does                                 |
| ------------------------ | -------------------------------------------- |
| `npm run typecheck`      | Strict TypeScript check (`tsc --noEmit`)     |
| `npm run lint`           | ESLint                                       |
| `npm run format`         | Format everything with Prettier              |
| `npm run format:check`   | Fail if anything is not formatted            |
| `npm test`               | Run all tests                                |
| `npm test -- --coverage` | Run all tests and enforce the coverage gates |

Before opening a pull request, run typecheck, lint, format check and tests with coverage. CI runs
the same four checks.

## Screens and navigation

A floating glass bar holds the three tabs: **Today** (ready-made outfits), **Closet** and
**Outfits** (favorites and rating history). The round **Add item** button beside it opens the form
from any tab. **Settings** opens from the gear on each tab, and Add item, Edit item and Settings
open above the tabs with a back control.

The app opens on Today, with up to 10 varied outfits ready. The **Workout**, **Casual**, **Work** and
**Formal** chips filter them, and tapping one opens it with its **Wear today**, favorite and reject
actions. **Refresh outfits** starts over, and asks the AI to rank them when an AI key is saved.

On the Closet tab, search is always visible. The round **Filters** button opens the category,
status, color, season and formality filters and shows how many are active, and **Clear filters**
resets them. The export reminder is a banner at the top of the list.

**Settings > Appearance** chooses light, dark or the device setting. The bar turns solid when the
device cannot blur or asks for reduced transparency.

## Performance test data

To try the app with a full closet, start it with `EXPO_PUBLIC_PERF_SEED=1000` set (for example
`EXPO_PUBLIC_PERF_SEED=1000 npm start` in bash, or `$env:EXPO_PUBLIC_PERF_SEED="1000"; npm start`
in PowerShell). The first start adds generated items with thumbnails, up
to that number. They live in their own database file, `wardrobe-perf.db`, so a real closet is
never touched. Without the variable nothing is seeded. Numbers measured this way in Expo Go are a
rough guide only; the release checklist needs a release build.

## Project layout

Strict TypeScript, Expo Router, `expo-sqlite`, Zustand and `expo-secure-store`.

| Folder        | Contents                                                                     |
| ------------- | ---------------------------------------------------------------------------- |
| `domain/`     | Pure TypeScript: rule engine, scoring, preference profile. No React or Expo. |
| `data/`       | SQLite repositories and numbered, forward-only migrations.                   |
| `services/`   | Weather, AI provider, export and secure storage, behind interfaces.          |
| `state/`      | Zustand stores that connect the screens to data and services.                |
| `app/`        | Screens (Expo Router).                                                       |
| `components/` | UI building blocks.                                                          |
| `.maestro/`   | End-to-end flows.                                                            |
| `plugins/`    | Expo config plugins that adjust the generated native projects.               |
| `docs/`       | Performance measurements and the release checklist.                          |

Dependencies point inward only: UI to services and data to domain. `domain/` never imports from
the other folders, and never touches the network.

## Naming

- Files: kebab-case, for example `closet-item-card.tsx`. Expo Router files in `app/` follow the router's rules.
- Components and types: PascalCase. Variables and functions: camelCase.
- Constants: UPPER_SNAKE_CASE. Database columns: snake_case.
- Text on screen uses `Text` from `components/themed.tsx`, never React Native's, so it follows light
  and dark appearance. Lint enforces this. Colors come from `domain/theme.ts`, not from hex values.

## Testing rules

- Jest and React Native Testing Library. The rule engine is tested with fixtures.
- **Tests never use the network.** The AI provider, the weather service and the device (location,
  files, sharing, network status) are replaced by fakes in every test.
- Every spec scenario maps to at least one test, with the scenario name in its title.
- A bug fix starts with a failing test.
- Coverage gates: 90% on `domain/`, 80% on `services/` and `data/`. `npm test -- --coverage` fails below them.
- The 55 fps list-scrolling target is a manual device check in the release checklist, not an automated test.

### End-to-end flows (Maestro)

The flows in `.maestro/` cover adding an item, suggesting and rating an outfit, and exporting. They
drive a real app, so they are not part of `npm test` or CI.

1. Install [Maestro](https://maestro.mobile.dev/getting-started/installing-maestro).
2. Install the app on a booted iOS simulator or Android emulator: `npx expo run:ios` or `npx expo run:android`.
3. Run `maestro test .maestro`. Each flow clears the app's data first, so use a test device.

## Privacy rules

- AI requests carry item metadata only (category, color, season, tags, formality). Never photos,
  names, notes or brands.
- A photo is sent to the AI only when the user taps Analyze photo, after the first-use third-party notice.
- The AI key lives in secure storage only. Never put it in SQLite, logs or exports.
- Every record carries a `user_id`.

## iPhone without a paid Apple account

1. Push a tag that starts with `ios-`, for example `git tag ios-1` and `git push origin ios-1`. GitHub
   builds an unsigned app (`.github/workflows/ios-sideload.yml`).
2. On GitHub, open **Actions**, then the finished run, and download **Wardrobe-ipa**. Unzip it to get
   `Wardrobe.ipa`.
3. Install it over USB with [Sideloadly](https://sideloadly.io/) and a free Apple ID. The app stops
   opening after 7 days unless it is installed again or refreshed by Sideloadly. Install over the
   existing app: deleting the app deletes the closet.

## Release process

- Every pull request runs typecheck, lint, format check and tests with coverage in GitHub Actions
  (`.github/workflows/ci.yml`). A failure blocks merging.
- Pushing a version tag (for example `v1.0.0`) starts an EAS Build for iOS and Android with the
  `production` profile (`.github/workflows/eas-build.yml`). It needs an `EXPO_TOKEN` repository secret.
- A preview build can be started by hand with `npx eas-cli build --platform all --profile preview`.
- Before tagging, work through `docs/release-checklist.md` on a physical device and record the
  performance results in `docs/performance.md`.
- **Store submission is manual.** Nothing is submitted automatically. Download the finished build
  from EAS and upload it to App Store Connect and the Google Play Console yourself.
