# Proposal

## Why

The app works but looks plain: text-only tabs, full-width buttons of equal weight and a flat white background. The owner has approved a floating, frosted-glass look with a warm light mode and a charcoal dark mode, and a simpler bottom bar. This is the first of three planned changes, and gives the later ones a style to build on.

## What Changes

- New visual style on every screen: warm frosted glass in light mode, dark glass in dark mode, with rounded cards, pill buttons, round icon buttons and one filled main action per screen.
- An appearance choice in Settings: System, Light or Dark. System stays the default.
- A floating bottom bar with three tabs (Today, Closet, Outfits) and a round Add item button, replacing the four text tabs.
- Today replaces the Suggest outfit tab. What it does is unchanged; its actions are restyled.
- Outfits combines the Favorites and History tabs behind a switch at the top.
- Add item moves from the closet screen to the round button, so it is reachable from every tab.
- Settings opens from a gear button on each main screen.
- No change to stored closet data, the rule engine, AI, weather, export format or privacy behavior.

Out of scope, planned as later changes:

- **Photos:** a two-column closet grid, outfit pictures, an item details sheet and larger thumbnails. Until then the closet stays a list and outfits stay text.
- **Today first:** opening the app on Today with an outfit ready. Until then the app opens on Closet.

Also out of scope: photo background removal, and the release-build performance checks still open from v1.

## Capabilities

### New Capabilities
- `app-appearance`: how the owner chooses light or dark appearance, and how translucent surfaces stay readable.

### Modified Capabilities
- `app-navigation`: the bottom bar changes from four tabs to three plus an Add item button, Favorites and History share one tab, Settings opens from a gear button, and content must clear the floating bar.

## Impact

- `app/`: the tab layout is replaced; `outfit` becomes `today`; `favorites` and `history` merge into `outfits`; `settings` gains an Appearance section.
- `components/`: new shared pieces for the background, glass surfaces, screen header, icon button and floating bar; existing components are restyled.
- `domain/theme.ts`: new palettes and contrast checks for translucent colors.
- `data/` and `state/`: one new setting, stored in the existing settings table with no migration. It is included in exports like other settings.
- Dependencies: `expo-blur` for the bar and `@expo/vector-icons` for icons. Both work offline.
- Tests, Maestro flows, README and the release checklist change where they refer to the old tabs and buttons.
