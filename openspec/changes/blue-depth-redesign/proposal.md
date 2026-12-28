# Proposal

## Why

The owner wants the app to look and feel like a reference picture they chose (a bike shop app, described in design.md): deep navy surfaces, a diagonal blue shape, raised cards, floating product pictures and controls that respond when touched. The current glass style has almost no motion, and the closet is a plain list.

## What Changes

- New look for every screen in both appearances: navy and blue with soft depth in dark mode, pale mist with white cards and blue-gray shadows in light mode. System, Light and Dark stay in Settings. This replaces the glass style of 2026-12-22, including its two fonts.
- Motion when the owner presses, selects, switches tabs, saves a favorite or logs an outfit as worn. Non-essential motion is off when the system's reduced-motion setting is on.
- The closet becomes a two-column photo grid, with a row of category tiles above it. The other filters stay behind the Filters control.
- Today shows its first three outfits as a stack the owner can swipe through, with the rest in the grid below.
- An opened outfit gets a large picture over the blue shape, and its text is split into Items and Why.
- Photos with a transparent background keep it. The owner removes backgrounds in another app before choosing the photo; clothing then floats on its card. Normal photos still work.
- The Add item button becomes a rounded square.

No change to the rule engine, stored closet fields, weather, export format or what is sent to the AI.

Out of scope:

- Removing backgrounds inside the app.
- Vibration on taps.
- Converting photos already in the closet. The owner replaces them one by one by editing the item.

## Capabilities

### New Capabilities
- `interface-motion`: how the interface responds to presses, selections and completed actions, and how it behaves with reduced motion.

### Modified Capabilities
- `app-appearance`: text must stay readable where colored shapes and gradients are used.
- `app-navigation`: the Add item button is no longer required to be round.
- `closet-items`: photos keep a transparent background, items are shown in a photo grid, and category filters are visible above it.
- `ready-outfits`: the first outfits are shown as a swipeable stack, and an opened outfit separates its items from the reasons for it.
- `outfit-picture`: clothing with a transparent background is shown whole.
- `ai-assistance`: photo analysis accepts photos with a transparent background.

## Impact

- `domain/`: new palettes, contrast pairings, motion constants and a rule for which photo format to store.
- `services/`: photo saving and photo analysis handle a second image format.
- `components/` and `app/`: new shared surfaces and motion pieces; every screen is restyled.
- Dependencies: adds `react-native-reanimated`, `react-native-gesture-handler` and `react-native-worklets` as direct dependencies at the versions Expo SDK 58 expects (today they are only installed through Expo Router), plus the Poppins font package. Figtree and Fraunces are removed.
- Tests, Maestro flows, README and the release checklist change where they refer to the old look or list.
- Performance: shadows, gradients and motion could slow scrolling, so a prototype is measured on the owner's phone before the screens are rebuilt.
