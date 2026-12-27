# Release checklist

Run before every release build goes to the stores. Record results in `docs/performance.md`.

## Automated (CI must be green)

- [ ] Typecheck, lint and tests with coverage pass.
- [ ] EAS Build succeeded for the version tag.

## Performance (physical reference device, release build)

- [ ] **Seed data.** Build with `EXPO_PUBLIC_PERF_SEED=1000` (`500` for the cold-start check, or the
      `perf` profile in `eas.json`). Items are generated with thumbnails in a separate database.
- [ ] **Cold start.** Force-quit, launch, time until the closet is interactive. Median of 5 is 2 s or less.
- [ ] **55 fps scroll.** Turn on the platform frame-rate overlay (Android: Profile GPU Rendering or
      Perfetto; iOS: Instruments Core Animation). Scroll the closet list top to bottom and back 3
      times with 1000 items. Frame rate stays at 55 fps or better and the list loads thumbnails, not
      full photos.
- [ ] Result written to `docs/performance.md` with date, device and version.

## Accessibility (manual, on a device)

- [ ] VoiceOver (iOS) and TalkBack (Android): add an item, suggest and rate an outfit, and export,
      using only the screen reader.
- [ ] System text size at the maximum (200%): every screen is usable and no control is clipped,
      including the current tab's name, the Filters panel and the export reminder banner.
- [ ] Light and dark appearance: every screen is readable in both.
- [ ] Settings > Appearance: Dark and Light override the device at once and after a restart, and
      System follows the device again.
- [ ] Reduce Transparency on (iOS): the floating bar is solid and every tab still works.
- [ ] Reduced motion on: screen transitions do not animate.

## Navigation and layout

- [ ] The floating bar shows Today, Closet and Outfits on every tab, and the current tab shows its
      name in bold. The app opens on Today with outfits ready.
- [ ] The round Add item button opens the form from each tab, and back returns to the same tab.
- [ ] The gear opens Settings from each tab, and back returns to the same tab.
- [ ] Outfits switches between Favorites and History, and keeps the choice when changing tabs.
- [ ] The last item of a long list scrolls clear of the bar, and the bar hides while typing.
- [ ] The Closet tab starts with search and Filters; the Filters button shows the number of active
      filters while the panel is closed, and Clear filters empties them.
- [ ] With an export reminder due, the banner scrolls away with the list.

## Privacy

- [ ] With AI on, the first photo analysis shows the third-party notice before anything is sent.
- [ ] An export opened on a computer contains no AI key.

## Open checks from the glass redesign

Not done when the change was archived on 2026-12-22.

- [x] Run the Maestro flows (`add-item`, `suggest-and-rate-outfit` and `export`) against an installed
      Android build. All passed on the emulator on 2026-12-27; see `docs/performance.md`.
- [ ] Run the Maestro flows on an iOS simulator (needs a Mac). `export` needs a step that closes the
      share sheet there.
- [ ] TalkBack on the Android phone reaches every tab and button. Record it in `docs/performance.md`.
- [ ] Compare scrolling 1000 items with the layout before the redesign, measured in one session. The
      new layout alone was measured with no janky frames.
