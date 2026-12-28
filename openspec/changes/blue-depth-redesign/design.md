# Design

## Context

See proposal.md for motivation and `specs/` for behavior. The reference is a bike shop app: navy screens, a diagonal cyan-to-blue shape behind the content, raised cards with soft shadows, pressed-in tabs and inputs, rounded squares, a geometric sans-serif font and product pictures without backgrounds. It is not stored in the repository.

Current state that shapes the approach:

- Colors come from `domain/theme.ts`, and tests check each text pairing over every color that can be behind it. Screens never hard-code a color.
- `Backdrop` already draws gradients with React Native's `experimental_backgroundImage`, and shadows use `boxShadow`, so neither needs a package.
- There is no animation code except the screen transition. Reanimated 4.8.1 and Gesture Handler 3.5.1 are installed only through Expo Router. Expo SDK 58 expects 4.7.1, `~3.3.0` and Worklets 0.13.3, which are the versions inside Expo Go.
- `expo-photo-platform.ts` saves every photo as JPEG, which fills transparent areas with a solid color. `ai-service.ts` always reports `image/jpeg`.
- On the owner's phone the closet scrolls at about 90 fps with 1000 items (release build, 2026-12-27).

## Goals / Non-Goals

**Goals:**
- One set of shared surfaces and motion pieces, so screens contain no animation or shadow code of their own.
- Closet scrolling stays at 55 fps or better on the reference phone, with no more than 1% janky frames.
- The app keeps running in Expo Go.

**Non-Goals:**
- A pixel match with the reference. Readability rules win where they differ.
- Tilted screens and cards. In the reference they are part of the presentation, not the app.
- Shared-element transitions between screens.

## Decisions

### Palettes
Both appearances use the same roles. Starting values, checked for 4.5:1 text over the background, both slab colors, cards, chips and tiles:

| Role | Dark | Light |
| --- | --- | --- |
| Background | `#222938` | `#e6ecf5` |
| Slab (behind text) | `#1f4a86` to `#2f3f94` | `#d3e3fb` to `#c9d8f8` |
| Slab (no text on it) | `#37c3ef` to `#4a4fe6` | `#9cc9fb` to `#7f9cf5` |
| Card | `#2f384b` | `#ffffff` |
| Tile / chip | `#3a455c` / `#38435a` | `#eef3fa` / `#f5f8fd` |
| Text / muted text | `#f4f7fc` / `#b9c4d6` | `#18233a` / `#47546d` |
| Links and details | `#7fd3f8` | `#1a4fb8` |
| Error / warning text | `#ffb0a8` / `#ffc06a` | `#a30f22` / `#7a4100` |
| Outline | `#a3afc6` | `#66758f` |
| Main action | `#1f6fe0` to `#4a4fe6`, white label | same |

White on the reference's cyan reaches only 2.1:1, so buttons start at a deeper blue and cyan is kept for edges, glows and the bright slab. The outline is a color with 3:1 contrast because the reference marks inputs with shadows alone, which is too faint for some people.

Cards become solid. Translucent cards no longer add anything on a flat background and cost more to draw. The bar keeps its blur and its solid fallback.

### Two slabs
`Backdrop` draws one rotated view with a linear gradient, clipped by the screen. It takes `emphasis`: `quiet` for screens where text can lie on it, and `bright` for the picture area of an opened outfit only. This is what lets the outfit screen look like the reference without putting text on cyan. Alternative: one bright slab with text kept clear of it, which no test could guarantee with long names and large text.

### Depth
Two named styles come from the theme: `raised` (cards, buttons, tiles) and `pressed` (inputs, the switch track). Each is one `boxShadow` value; `pressed` uses an inset shadow, which needs Android 10 or later and is simply absent below that. Outlines carry the meaning, so nothing is lost. Cards in the closet grid use at most one shadow each.

### Font
Poppins 400, 400 italic, 600 and 700 replace Figtree and Fraunces. The `display` variant stays as a name and maps to heavier Poppins weights, so screens do not change their text code. Poppins is wider than Figtree; the 200% text checks are repeated for that reason.

### Motion with Reanimated
Animations run on the UI thread, so they stay smooth while the closet loads. Add the three packages with `npx expo install`, which selects Expo Go's versions, and confirm that Expo Router still resolves to a single copy. Alternative: React Native's own `Animated`, which needs no package but cannot follow a swipe as smoothly or animate the tab marker's width on the UI thread.

All durations, scales and springs are constants in `domain/motion.ts`:

| Constant | Value |
| --- | --- |
| `PRESS_SCALE` | 0.96 |
| `PRESS_MS` | 120 |
| `SELECT_MS` | 180 |
| `TAB_MARKER_MS` | 220 |
| `CONFIRM_MS` | 450 |
| `STACK_SWIPE_FRACTION` | 0.25 of the card's width |

`CONFIRM_MS` stays under the half second allowed by the spec, and a domain test checks it.

Shared pieces, which screens use instead of animating anything themselves:
- `PressableScale`: replaces `Pressable` in buttons, cards, chips and tabs.
- `useMotion()`: returns durations of zero and a scale of 1 when `useReducedMotion()` is true, so reduced motion is handled in one place.
- `SelectionMarker`: the moving marker behind the current tab and switch option.

An action runs on press, and its animation follows. Wear today records first, then shows the check mark for `CONFIRM_MS`, then goes back.

### Outfit stack
Three cards drawn on top of each other, moved with one shared value and a pan gesture that starts only on sideways movement (`activeOffsetX`, `failOffsetY`), so the screen still scrolls. The position is remembered by outfit key, not by index, so an AI re-ordering does not swap the card under the owner's finger. Next and Previous are normal buttons under the stack. The number of cards is `STACK_SIZE = 3` in `domain/`, with a pure `splitReadyOutfits` function for the stack and the grid.

### Transparent photos
`domain/photo-format.ts` decides from the picked file's type: PNG and WebP sources are stored as WebP, everything else as JPEG as today. WebP keeps transparency, is supported by the image library on both platforms and is much smaller than PNG at 1600 px. The camera always gives JPEG.

The stored file's extension (`.webp` or `.jpg`) is the only record needed, so there is no migration. `isCutout(path)` reads it for two decisions: show the picture whole instead of filling its area, and report `image/webp` or `image/jpeg` to the AI provider.

An opaque PNG, such as a screenshot, is also shown whole. That is harmless and avoids reading pixels. Alternative: checking pixels for transparency, which needs native code.

Photo-shaped shadows are not used, because React Native draws them only on newer Android versions. A soft ellipse under the clothing gives the floating look on both platforms.

### Closet grid
The list stays a `FlatList` with `numColumns={2}`, one column from `ONE_COLUMN_FONT_SCALE`. Cards have a fixed picture ratio, so rows line up. The category row is a `ChipGroup` with All first, bound to the existing `filters.category`; the category group is removed from the filter panel. Thumbnails stay at 300 px. Two columns on a 1080 px wide phone show a picture about 480 px wide, so thumbnails will look softer than now; the prototype task judges this by eye, and changing the size is outside this change because existing thumbnails would have to be made again.

## Risks / Trade-offs

- [Shadows and gradients slow the closet] → A prototype is measured on the phone in a release build before any screen is rebuilt. The order of fallbacks is: no shadow on grid cards, then a flat card color, then no slab behind the closet.
- [Installing Expo's older Reanimated breaks Expo Router, which now uses 4.8.1] → The first task checks for a single copy, runs the test suite and opens the app in Expo Go before anything is built on it.
- [Normal photos look less like the reference than cutouts] → Cards are designed with normal photos first, and the prototype is judged with both.
- [Android navigates by TalkBack and cannot swipe the stack] → Next and Previous buttons are always shown.
- [WebP is not kept transparent on one platform] → The prototype saves and reloads one cutout on Android and on iOS. If one fails, that source is stored as PNG and the extension rule covers `.png` as well.
- [The work spans every screen] → Groups are ordered so that the app works and passes its tests after each one.

## Migration Plan

No stored data changes. Existing JPEG photos keep working. The change can be reverted in git; photos saved as WebP in the meantime would still display, but photo analysis of them would report the wrong format.
