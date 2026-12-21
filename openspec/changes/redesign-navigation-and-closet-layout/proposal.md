# Proposal

## Why

On a phone the closet screen is cramped: four full-width navigation buttons and the export reminder stay pinned above the list and take about 60% of the screen, and five filter groups sit above the first item, so the closet itself is the smallest part of the screen. A tidier layout makes the closet the main thing and puts the other screens one tap away.

## What Changes

- Replace the four pinned navigation buttons with a bottom tab bar: Closet, Suggest outfit, Favorites, History.
- Open Settings from a gear in the header of the top-level screens, not from a button or a tab.
- Collapse the search and the five filter groups: search stays visible, and the filters sit behind one Filters button that shows how many are active.
- Move Add item next to the search and Filters controls so the list starts directly below them.
- Turn the export reminder into a slim banner with Export and Dismiss actions, so it no longer pushes the list down. Its rules (when it shows, dismissal for 7 days) do not change.
- Apply a consistent, simple visual style (spacing, headers, cards, the existing accent color) across the tab screens.
- No change to features, data, the rule engine, AI, weather, export format or privacy behavior.

Out of scope: a photo grid for the closet, per-item action menus, new screens, a copy of an external Figma design (it could not be opened), and the release-build performance checks left open from the previous change.

## Capabilities

### New Capabilities
- `app-navigation`: how the user moves between the top-level screens, how Settings is reached, and how the export reminder is presented without covering the list.

### Modified Capabilities
- `closet-items`: the "Browse, search and filter" requirement changes so the filters are collapsed behind one control that shows the active count, with search always visible.

## Impact

- `app/`: the routes move into a tab group; `app/index.tsx` and `app/_layout.tsx` change; Settings, Add item and Edit item stay as screens above the tabs.
- `components/`: `home-navigation.tsx` is removed; `closet-list.tsx`, `closet-filter-bar.tsx` and `export-reminder.tsx` change; a filter panel component is added.
- `domain/closet-filter.ts`: a pure helper that counts active filters.
- Tests: the screen, accessibility and motion tests that reference the old layout are updated.
- No new dependency is planned; Expo Router already provides tabs. Tab labels are text, not icons, because no icon package is installed.
- Existing `app-quality` rules (touch targets, contrast, text scaling, screen reader labels, reduced motion, 55 fps scrolling) continue to apply unchanged.
