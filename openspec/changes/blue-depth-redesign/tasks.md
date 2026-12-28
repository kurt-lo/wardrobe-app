# Tasks

## 1. Prototype and speed check

- [ ] 1.1 Add `react-native-reanimated`, `react-native-gesture-handler` and `react-native-worklets` with `npx expo install`; verify `npx expo-doctor` reports no mismatch, `npm ls` shows one copy of each, the test suite passes and the app opens in Expo Go on the phone
- [ ] 1.2 On a throwaway branch, build the closet as a two-column grid with raised gradient cards, the quiet slab and press scaling; verify in a release build on the phone with the 1000-item seed, using the same scroll method as 2026-12-27, that it holds 55 fps or better with at most 1% janky frames, and record the numbers and any fallback chosen in `docs/performance.md`
- [ ] 1.3 In the same prototype, save a transparent PNG as WebP and show it again on Android and on iOS; verify that the background stays transparent on both, and update design.md if one platform needs PNG
- [ ] 1.4 Show the owner screenshots of the prototype in light and dark with a cutout, a normal photo and a 300 px thumbnail in the grid; verify that the owner approves the look before group 2 starts

## 2. Colors, font and depth

- [ ] 2.1 Replace both palettes in `domain/theme.ts`, add the slab, gradient and outline roles and extend the contrast pairings; verify with domain tests named "Text over the background shape", "Text on a gradient button" and "Outline without shadows", and with the existing "Text over the light background" and "Bar over a photo"
- [ ] 2.2 Replace Figtree and Fraunces with Poppins and remove the old packages; verify with the updated font tests and that the app still opens when a font fails to load
- [ ] 2.3 Rebuild `Backdrop` with the quiet and bright slab and add the raised and pressed styles; verify with component tests for both emphases in both appearances
- [ ] 2.4 Restyle `Card`, `ActionButton`, `IconButton`, `ChipGroup`, `TextField`, `ScreenHeader` and the settings sections; verify with the existing accessibility tests "Buttons" and "Large text", and that no component contains a hard-coded color

## 3. Motion pieces

- [ ] 3.1 Add `domain/motion.ts` and `useMotion()`; verify with a domain test that every confirmation is at most 500 ms, and a component test that turning reduced motion on while the app is open removes all durations and scaling
- [ ] 3.2 Add `PressableScale` and use it in every button, card, chip and tab; verify with tests named "Press and release" and "Press turns into a scroll"
- [ ] 3.3 Add `SelectionMarker` and use it for the tabs and the Favorites and History switch, and animate chip selection; verify with tests named "Select a chip", "Tab marker moves", "Quick taps" and "Reduced motion selection"
- [ ] 3.4 Restyle the floating bar and make the Add item button a rounded square; verify with the existing test "Add item from any tab" and the bar's blur and solid fallback tests

## 4. Transparent photos

- [ ] 4.1 Add `domain/photo-format.ts` with the storage rule and `isCutout`; verify with domain tests for JPEG, PNG, WebP, HEIC and an unknown type
- [ ] 4.2 Pass the picked file's type through the photo service and store WebP where the rule says so, for the photo and its thumbnail; verify with a service test named "Transparent background kept", and on the phone with a real cutout
- [ ] 4.3 Report the actual format to the AI provider; verify with tests named "Analyze a cutout" and "Cutout not sent by itself", using the fake provider
- [ ] 4.4 Verify with an export test that an archive contains a WebP photo unchanged and that its JSON names the same file
- [ ] 4.5 Add a short README section on preparing cutouts (save as PNG, crop close, prefer an app that works on the phone); verify the steps by following them once with a real photo

## 5. Closet and item screens

- [ ] 5.1 Turn the closet list into the photo grid; verify with tests named "Items in two columns", "Large text closet", "Card without a photo", "Cutout on a card" and "Normal photo on a card"
- [ ] 5.2 Add the category row with All and remove categories from the filter panel; verify with tests named "Filter by category", "Filters collapsed by default", "Active filter count", "Clear filters" and "Show all categories"
- [ ] 5.3 Restyle the add and edit screens, including the photo preview for cutouts; verify with the existing item editor tests, including the scroll to the first missing field

## 6. Today and outfits

- [ ] 6.1 Show cutouts whole in the outfit picture; verify with tests named "Outfit of cutouts" and "Cutouts mixed with normal photos", and the existing "Combined outfit picture"
- [ ] 6.2 Add `splitReadyOutfits` and the stack with its buttons and position; verify with tests named "Outfits split between stack and grid", "Three outfits or fewer", "Swipe to the next outfit", "Browse without swiping", "Open the front outfit" and "Stack follows new suggestions"
- [ ] 6.3 Rebuild the opened outfit with the bright slab behind the picture and the Items and Why choice; verify with tests named "Open an outfit", "Items first", "Why this outfit", "Why without weather or AI" and "Actions under the picture"
- [ ] 6.4 Add the favorite and Wear today confirmations; verify with tests named "Favorite confirmed", "Worn confirmed", "Action saved before the animation ends" and "Reduced motion confirmation"
- [ ] 6.5 Restyle Favorites and History; verify with the existing tests "Picture in Favorites" and "Picture in History"

## 7. Checks on devices

- [ ] 7.1 Update the Maestro flows for the grid, the category row and the stack; verify that `add-item`, `export` and `suggest-and-rate-outfit` pass on the Android emulator against a release build
- [ ] 7.2 Repeat the cold start and scrolling checks on the phone in a release build; verify 2 s or less and 55 fps or better, and record both in `docs/performance.md`
- [ ] 7.3 Check every screen on the phone in light and dark, at 200% text, with reduced motion and with TalkBack; verify by recording the results, and update `docs/release-checklist.md` for the new screens
