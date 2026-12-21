# Design

## Context

The closet screen (`app/index.tsx`) stacks `HomeNavigation` (four buttons), `ExportReminder` and `ClosetList` in a column. Only the list scrolls, and the filter bar lives in the list header. All other screens are plain stack screens. See proposal.md for the motivation. Expo Router already exports `Tabs`, no icon package is installed, and the theme module already supplies contrast-checked colors, minimum target sizes and reduced-motion handling that the new screens must keep using.

## Goals / Non-Goals

**Goals:**
- The closet list starts directly under one row of controls (search, Filters, Add item).
- Navigation is a bottom tab bar, with Settings in the header.
- The result stays within every `app-quality` rule, including 55 fps scrolling with 1000 items.

**Non-Goals:**
- Photo grid, per-item action menus, new features or data changes.
- Matching an external design file. It could not be read, so the style is "neat and simple" on the existing palette.
- Closing the release-build performance checks (9.3 and 9.4) from the previous change.

## Decisions

### Tabs with Expo Router's `Tabs`
Move the four top-level routes into an `app/(tabs)/` group with a `_layout.tsx` using `Tabs`: `index` (Closet), `outfit`, `favorites`, `history`. `item/new`, `item/[id]` and `settings` stay in the root stack, so they open above the tabs and go back to the tab the user came from. Alternative: keep the stack and build a custom bar (more code, and screen reader and focus behavior would have to be rebuilt by hand).

### Text-only tab labels
No icon package is installed, and adding one for four tabs is a new dependency for little gain. Tabs use text labels. The current tab is shown with a bold label and a top indicator bar, not color alone. Alternative: add `@expo/vector-icons` later if icons are wanted.

### Settings in the header
`headerRight` on each tab screen shows a text "Settings" control with the minimum touch target and an accessible name. It is not a tab, because it is rarely used and would crowd a four-tab bar at 200% text size.

### Filters behind one control
`ClosetFilterBar` is split: search stays visible in the list header with an adjacent Filters button and Add item button. The five chip groups move into a `ClosetFilterPanel` that expands below that row. The Filters button shows "Filters (n)" and carries `accessibilityState.expanded`. A Clear filters action resets the search text and every filter to the defaults; it never touches data. Panel state (open or closed) is local UI state and starts closed. The count comes from a pure `countActiveFilters` in `domain/closet-filter.ts` that counts category, color, season, formality and a non-default status; the search text is not counted because it is already visible. Alternative: a modal sheet (heavier, hides the list while choosing).

### Reminder as a banner in the list
`ExportReminder` renders one compact banner row with the message and two small actions, and it is rendered in the list header so it scrolls away with the list instead of being pinned. Reminder rules in `domain/export-reminder.ts` do not change. Alternative: a pinned banner (keeps it visible but costs space on every screen).

### Visual style
Add a small set of spacing and radius constants to `components/theme.ts` (named constants, one module) and use them in the tab screens, headers and cards so margins are consistent. Colors stay the existing accent and surface tokens, so the contrast checks in `domain/theme.ts` keep covering the new screens.

## Risks / Trade-offs

- [Tab bar at 200% text size clips labels] → a wrapped second line was clipped by the tab bar on Android (found in the emulator check), so each label stays on one line and shrinks to fit its tab; covered by an accessibility test and a device check at 200% text.
- [Moving routes changes deep links and test paths] → the app has no external deep links beyond the `wardrobe` scheme; existing screen tests are updated with the new routes.
- [Header list content changes scroll cost] → the filter panel adds no rows when collapsed, so list rendering is unchanged; re-run the Expo Go scroll check with 1000 items and compare with the earlier numbers. The release-build check stays open from the previous change.
- [Text-only tabs look plain] → accepted for now; icons can be added without changing behavior.
