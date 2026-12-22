# Tasks

## 1. Tab navigation

- [x] 1.1 Move the Closet, Suggest outfit, Favorites and History routes into an `app/(tabs)/` group with a `Tabs` layout and text labels, keep `item/new`, `item/[id]` and `settings` in the root stack, and remove `HomeNavigation`; verify with tests named "Switch tab", "Tabs always reachable" and "Add item and return" that each tab renders, the bar is present on every tab and going back from Add item returns to the Closet tab
- [x] 1.2 Mark the current tab by more than color (bold label and indicator) and give every tab an accessible name and the minimum touch target; verify with a test named "Large text tabs" and the existing target-size checks
- [x] 1.3 Add a Settings control to the header of each tab; verify with a test named "Open settings" that it opens Settings and back returns to the same tab, and that it meets the target size

## 2. Collapsible closet filters

- [x] 2.1 Add a pure `countActiveFilters` to `domain/closet-filter.ts` (category, color, season, formality and non-default status; not search text); verify with domain tests for each filter and for the default state, keeping `domain/` coverage at 90%
- [x] 2.2 Split `ClosetFilterBar` into an always-visible search row (search, Filters button showing "Filters (n)", Add item) and a `ClosetFilterPanel` with the five chip groups and a Clear filters action; verify with tests named "Filters collapsed by default", "Active filter count" and "Clear filters", plus the existing "Filter by category" and "Search offline" tests still passing
- [x] 2.3 Give the Filters button `accessibilityState.expanded` and keep the panel's chips and Clear action at the minimum target size; verify with an accessibility test and a 200% text test that nothing clips

## 3. Reminder banner and layout polish

- [x] 3.1 Render the export reminder as one compact banner (message, Export, Dismiss) in the closet list header so it scrolls with the list; verify with tests named "Reminder with a long closet" and "Dismiss from the banner" and with the existing export-reminder rules tests unchanged
- [x] 3.2 Add spacing and radius constants to `components/theme.ts` and apply them to the tab screens, headers and closet cards for a consistent, simple look using the existing palette; verify the contrast tests still pass for every themed color in light and dark mode and review screenshots of all four tabs on the phone or the emulator

## 4. Verification and documentation

- [x] 4.1 Run the full gate: `npx tsc --noEmit`, `npx eslint .`, `npx prettier --check .` and `npx jest --coverage` with coverage thresholds met; verify all pass
- [ ] 4.2 Check the redesigned app on the Android phone in Expo Go with the 1000-item seed (`EXPO_PUBLIC_PERF_SEED=1000`): all tabs, filters, add and edit item, settings and export work, and `dumpsys gfxinfo` shows scrolling no worse than the earlier run (0 janky frames); verify by recording the result in `docs/performance.md` as an indicative run. The emulator run is recorded there (everything works; 200% text found and fixed a clipped tab label); the phone scroll comparison against the earlier 0 janky frames is still to be done
- [x] 4.3 Update the README screen descriptions and the release checklist for the new navigation; verify the documented steps match what the app shows

## Workflow follow-up

- Archive this change after review and confirm the `app-navigation` main spec is created and the `closet-items` requirement is updated.
