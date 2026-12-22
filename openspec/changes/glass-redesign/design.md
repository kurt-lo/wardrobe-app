# Design

## Context

See proposal.md for motivation. The approved look is in `mockups/final-light-mode.png` and `mockups/final-dark-mode.png`. The mockups show all three planned changes: this one delivers their colors, surfaces, buttons and bar, not the photo grid, outfit pictures or automatic suggestion.

Current state that shapes the approach:

- Every color comes from `domain/theme.ts` through `useTheme()`, which reads React Native's `useColorScheme()`. A test forbids colors in screen files.
- The tab bar is Expo Router's `Tabs` with text labels. Screen headers are the navigator's own.
- `closet` loads before the first screen, so a stored setting can be read at the same point.
- `expo-blur` for SDK 58 blurs on Android only when the content behind is wrapped in a `BlurTargetView`. It is efficient on Android 12 and later. ([Expo BlurView docs](https://docs.expo.dev/versions/latest/sdk/blur-view/))

## Goals / Non-Goals

**Goals:**
- One set of shared pieces that the later photo and Today changes reuse.
- Contrast that is proven by tests, including through translucent layers.
- Closet scrolling no worse than before the change.

**Non-Goals:**
- Exact pixel match with the mockups. Accessibility rules win where they differ.
- A custom font. The mockups use Figtree; the app keeps the system font, which scales and renders every language without bundled files.
- New animations.

## Decisions

### Appearance override through React Native's `Appearance`
A pure `parseAppearanceMode` in `domain/` turns a stored string into `system`, `light` or `dark`, with `system` for anything else. The value lives in the settings table under `appearance_mode`. A small `appearance-store` loads it in `startApp` and applies it through an injected `setColorScheme` function (`auto` for system). `useColorScheme()` then reports the chosen scheme, so `useTheme()`, the navigation theme and native controls follow with no further change. Alternative: a React context holding the mode (native keyboards, dialogs and blur tint would not follow).

The loading spinner may show in the device's scheme for a moment, because the setting is read from the database. No main screen is shown before it is applied.

### Palettes with named translucent layers
`Palette` gains `mutedText`, `card`, `tile`, `chip`, `barTint`, `barSolid`, `barActive`, `onBarActive` and `backdrop` (a base color plus gradient stops). Translucent values are stored as a hex color and an opacity. A pure `composite` function blends a layer over a color, and the contrast tests check each text pairing over every backdrop stop.

Starting values, checked at 4.5:1 or better for text over all stops:

| Role | Light | Dark |
| --- | --- | --- |
| Backdrop base | `#efe6d9` | `#17181a` |
| Backdrop stops | `#f3c9a4`, `#a9c6cf`, `#c9cfa6` | none (flat) |
| Text / muted text | `#1c2420` / `#475049` | `#f6f6f6` / `#b4b6ba` |
| Card | white at 50% | `#242629` |
| Tile (photo placeholder) | white at 42% | `#4a4e55` |
| Main action / text on it | `#1d3a31` / `#ffffff` | `#ffffff` / `#0a0a0a` |
| Error text / warning text | `#8f0019` / `#6b3800` | `#ff8a80` / `#ffb74d` |
| Input and chip outline | `#5f6a62` | `#8c8c8c` |

The dark tile is lighter than in the mockup, because charcoal clothes almost disappeared there. Text on a tile uses only the main text color: muted text on the dark tile reaches just 4.1:1.

### Blur only on the bar
The bar is the only blurred surface. Cards are translucent without blur: the background behind them is already smooth, so blur would add cost per row and look the same. Alternative: blurred cards (a blur per visible row while scrolling).

The bar's tint is at least 70% opaque (`BAR_TINT_OPACITY`), more than in the mockup. At the mockup's 40%, dark labels would fail over a black photo. A test composites the tint over pure black and pure white.

`GlassSurface` picks blur or solid. It is solid when reduce transparency is on (iOS reports this) or on Android below 12, using `dimezisBlurViewSdk31Plus` and an API level check.

### Custom bar on Expo Router's headless tabs
Use `Tabs`, `TabSlot`, `TabList` and `TabTrigger` from `expo-router/ui`. The layout can then wrap `TabSlot` in one `BlurTargetView` and draw the bar after it, which is what Android blur needs. Alternative: the current `Tabs` with a `tabBar` function, which gives no place to wrap all screens in one blur target.

Headless tabs do not supply everything the old bar did, so the bar sets the tab role, selected state and accessible name itself. Task 1.2 proves this approach on the phone before any screen is restyled. If it fails, the fallback is the current `Tabs` with a custom `tabBar` and a solid bar on Android; the specs allow this.

### Routes
`app/(tabs)/` holds `today`, `index` (Closet) and `outfits`, shown in that order. The app keeps opening on `index`. `outfits` renders `FavoritesList` or `RatingHistoryList` under a two-part switch, whose state is kept in the screen because tab screens stay mounted. `item/new`, `item/[id]` and `settings` stay in the root stack.

### Shared pieces
- `Backdrop`: the background, drawn once behind the tabs and once per stacked screen. It uses React Native's built-in gradient style, so it needs no package. If that style does not render radial gradients correctly on the phone, use `expo-linear-gradient`.
- `ScreenHeader`: title and gear button, placed below the status bar with safe-area insets.
- `IconButton`: round, with a required accessible name.
- `FloatingBar`: the tabs and the Add item button. It publishes its height, and screens use `useBarClearance()` as bottom padding. It hides while the keyboard is open.
- `ActionButton`: becomes pill-shaped, with the same props.

### Icons
`@expo/vector-icons`, using one family. The font ships with the app, so icons work offline. Alternative: `expo-symbols` (Apple's symbols, not one look for both platforms).

### Today actions
Before a suggestion, Suggest outfit is the main action. After one, Wear today is the main action, with a round heart (Save to favorites) and a round thumbs-down (Reject), and Suggest outfit becomes secondary. The mockup shows a refresh arrow for the last button. Rejecting records a dislike that affects later suggestions, so a refresh arrow would mislead. Store actions do not change.

### Shorter list buttons
Favorites and History show "Remove" and "Delete" as button text. The full description stays as the accessible name, through a new optional `accessibilityLabel` on `ActionButton`.

## Risks / Trade-offs

- [Blur slows closet scrolling on Android] → one blur only; measured on the phone with 1000 items in task 1.2 and again at the end. If scrolling gets worse, Android uses the solid bar.
- [Icon-only tabs are harder to recognize] → the current tab shows its name, all have accessible names, and there are only three.
- [The current tab's name does not fit at 200% text] → the label stays on one line and shrinks to fit, as today; checked by a test and on the device.
- [Forcing a scheme may restart the Android activity] → checked in task 2.3: changing the mode must keep the user on Settings.
- [History takes one more tap] → accepted by the owner for a simpler bar.
- [Many tests and Maestro flows name the old tabs and buttons] → each task updates the ones it affects, so the suite stays green per group.

## Migration Plan

No data migration. The setting is absent until the user chooses, which means System. Rolling back to the previous version leaves an unused `appearance_mode` setting, which is harmless.
