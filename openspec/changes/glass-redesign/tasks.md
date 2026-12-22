# Tasks

## 1. Foundations and blur check

- [x] 1.1 Install `expo-blur` and `@expo/vector-icons` with `npx expo install`; verify `npx expo-doctor` reports no version mismatch and the existing test suite still passes
- [ ] 1.2 Build a throwaway tab layout with `expo-router/ui`, one `BlurTargetView`, a blurred bar and the gradient background, and run it on the Android phone with the 1000-item seed; verify that tabs switch, the blur updates while scrolling and the gradient renders, compare `dumpsys gfxinfo` with the current layout measured in the same session, and record the result and the chosen approach (blur or solid on Android) in `docs/performance.md`
- [x] 1.3 Add the new light and dark palettes, `composite` and the bar opacity constant to `domain/theme.ts`; verify with domain tests named "Text over the light background" and "Bar over a photo" that cover every text pairing over every backdrop stop, with `domain/` coverage at 90% or more

## 2. Appearance choice

- [x] 2.1 Add `parseAppearanceMode` in `domain/` and load and save functions for `appearance_mode` in `data/`; verify with tests for each mode and one named "Unrecognized stored choice"
- [x] 2.2 Add an appearance store that applies the mode through an injected function, and load it in `startApp` before the first screen; verify with tests named "System by default" and "Choice kept after restart"
- [x] 2.3 Add an Appearance section with System, Light and Dark to Settings; verify with tests named "Choose dark" and "Return to system", and on the phone that changing the mode applies at once and stays on the Settings screen

## 3. Shared glass pieces

- [x] 3.1 Add `Backdrop` and `GlassSurface` with the solid fallback; verify with tests named "Blur unavailable" and "Reduce transparency", including turning the setting on while the app is open
- [x] 3.2 Add `IconButton` and `ScreenHeader` with the gear button, and restyle `ActionButton`, `ChipGroup` and `TextField`, adding the optional `accessibilityLabel` to `ActionButton`; verify with the existing "Buttons", "Large text" and "Color independence" accessibility tests, extended to the new pieces

## 4. Floating bar and routes

- [x] 4.1 Replace the tab layout with the floating bar and the routes `today`, `index` and `outfits`, opening on Closet, and remove `TabLabel` and `SettingsLink`; verify with tests named "Switch tab", "Tabs always reachable", "Open settings" and "Large text tabs"
- [x] 4.2 Add the round Add item button to the bar and remove the one on the closet screen; verify with tests named "Add item from any tab" and "Add item and return"
- [x] 4.3 Build the Outfits screen with the Favorites and History switch; verify with tests named "Open history" and "Outfits choice kept between tabs"
- [x] 4.4 Add bottom clearance on every tab and hide the bar while the keyboard is open; verify with tests named "Last item reachable" and "Keyboard open"
- [ ] 4.5 Update the Maestro flows for the new tabs, Add item button and Settings button, and the README's screen descriptions; verify by running the add-item and export flows on the Android emulator, and record any flow that could not be run

## 5. Restyle the screens

- [x] 5.1 Restyle the Closet tab: rounded search field, round Filters button with the active count, item cards on glass and the reminder banner; verify the existing closet tests pass, including "Filters collapsed by default", "Active filter count" and "Item card"
- [x] 5.2 Restyle Today with the main action rules and the heart and thumbs-down buttons; verify with a test named "Main action with a suggestion", and the existing "Save favorite", "Log as worn", "Reject" and "No valid outfit" tests
- [x] 5.3 Restyle the favorites and history rows with short button text and full accessible names; verify the existing "Save favorite", "Rating history view" and "Delete rating" tests pass
- [x] 5.4 Restyle Add item, Edit item, Settings and the loading and error screens; verify the existing item editor, AI, weather and export screen tests pass and that no screen file contains a color
- [ ] 5.5 Update the suggest-and-rate Maestro flow for the new Today actions and Outfits switch; verify by running it on the Android emulator

## 6. Integration checks

- [x] 6.1 Run `npx tsc --noEmit`, `npx eslint .`, `npx prettier --check .` and `npx jest --coverage`; verify all pass with the coverage thresholds met
- [ ] 6.2 Check the finished app on the Android phone with the 1000-item seed in light and dark mode: every screen readable, nothing clipped at 200% text, and TalkBack reaches every tab and button; verify by recording the results in `docs/performance.md`, with scrolling no worse than the layout measured in task 1.2
- [ ] 6.3 Update `docs/release-checklist.md` for the three tabs, the Add item button, the appearance choice and the reduce-transparency check; verify each step against the running app

## Workflow follow-up

- Archive this change after review and confirm that the `app-appearance` spec is created and `app-navigation` is updated.
- Then plan the photos change, followed by the Today first change.
