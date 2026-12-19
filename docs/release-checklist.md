# Release checklist

Run before every release build goes to the stores. Record results in `docs/performance.md`.

## Automated (CI must be green)

- [ ] Typecheck, lint and tests with coverage pass.
- [ ] EAS Build succeeded for the version tag.

## Performance (physical reference device, release build)

- [ ] **Seed data.** Create 1000 items with photos (500 for the cold-start check).
- [ ] **Cold start.** Force-quit, launch, time until the closet is interactive. Median of 5 is 2 s or less.
- [ ] **55 fps scroll.** Turn on the platform frame-rate overlay (Android: Profile GPU Rendering or
      Perfetto; iOS: Instruments Core Animation). Scroll the closet list top to bottom and back 3
      times with 1000 items. Frame rate stays at 55 fps or better and the list loads thumbnails, not
      full photos.
- [ ] Result written to `docs/performance.md` with date, device and version.

## Accessibility (manual, on a device)

- [ ] VoiceOver (iOS) and TalkBack (Android): add an item, suggest and rate an outfit, and export,
      using only the screen reader.
- [ ] System text size at the maximum (200%): every screen is usable and no control is clipped.
- [ ] Light and dark appearance: every screen is readable in both.
- [ ] Reduced motion on: screen transitions do not animate.

## Privacy

- [ ] With AI on, the first photo analysis shows the third-party notice before anything is sent.
- [ ] An export opened on a computer contains no AI key.
