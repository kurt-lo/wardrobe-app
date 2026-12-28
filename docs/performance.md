# Performance measurements

Targets come from the `app-quality` spec. Each result is recorded here by the person who ran the
check on the reference device. Both targets were met on Android on 2026-12-27; iOS is not measured.

## Reference device

| Field        | Value                                                                   |
| ------------ | ----------------------------------------------------------------------- |
| Device model | Infinix X6885 (Infinix HOT 60 Pro)                                      |
| OS version   | Android 16                                                              |
| Build        | Release build (not a development build), arm64, signed with a debug key |

## Cold start: closet interactive within 2 s with 500 items

How to measure: install a release build, seed 500 items (see the release checklist), force-quit the
app, launch it, and time from the tap on the icon until the closet list responds to a scroll or tap.
Record the median of 5 launches.

| Date       | App version | Launches (s)                 | Median (s) | Result |
| ---------- | ----------- | ---------------------------- | ---------- | ------ |
| 2026-12-27 | 1.0.0       | 0.99, 0.88, 1.12, 0.87, 0.92 | 0.92       | Pass   |

Measured with adb instead of by hand: from the launch command until the closet's first items were drawn
(`PERF closet_ready` in the log), so it includes Android's own startup. The app was opened straight on
the closet with `wardrobe://closet`. A normal launch, which opens Today, had its data loaded after a
median of 0.65 s; the time until Today shows outfits was not measured.

## Scrolling: at least 55 fps with 1000 items

How to measure: see the release checklist. Record the lowest of 3 passes.

| Date       | App version | Frame rate (fps)   | Thumbnails used  | Result |
| ---------- | ----------- | ------------------ | ---------------- | ------ |
| 2026-12-27 | 1.0.0       | 85.7 (median 89.9) | Yes, test images | Pass   |

Three passes of 36 fast swipes down to item 1000 and 36 back up, with the screen at 90 Hz. 85.7 is the
slowest single swipe. `dumpsys gfxinfo` counted 0 janky frames in about 27,400, and the longest gap
between frames was 33 ms. The way up ended near item 56, not at the very top. The thumbnails are small
generated images, not real photos, and frame times do not show work on the JavaScript thread.

## Indicative run in Expo Go (not the release check)

Run on 2026-12-20 on an Infinix X6885 (Infinix HOT 60 Pro), Android 16, with the app running inside
Expo Go from the development server, not a release build. It used 1000 generated items with JPEG
thumbnails, started with `EXPO_PUBLIC_PERF_SEED=1000` (its own `wardrobe-perf.db`, so the real
closet is untouched). A development build is slower than a release build, so these numbers are a
rough guide and do **not** count towards the targets above. The release-build results are in the
sections above.

| Check                                           | Result                                                 |
| ----------------------------------------------- | ------------------------------------------------------ |
| App start to first closet frame, 1000 items     | 762, 822, 831, 848, 861 ms; median 831 ms (5 launches) |
| Scrolling, 3 passes of 14 up/down swipes        | 0 janky frames in each; 95th percentile 11 to 12 ms    |
| Seeding 1000 items with 24 thumbnails           | about 25 s, once                                       |
| Outfit suggestion over 1000 items, with weather | about 3.5 s including the weather request              |
| Export of 1000 items                            | share sheet shown in under 12 s                        |

What these do not show: the start time is measured inside the app (database open to first closet
frame), so it leaves out the phone's native launch and the JavaScript bundle load. The frame times
come from `dumpsys gfxinfo` and cover rendering only, not work on the JavaScript thread.

## Indicative run of the redesigned screens on the Android emulator (not the release check)

Run on 2026-12-21 on the Android Studio emulator (Medium Phone, API 37, 1080 x 2400, software
graphics) in Expo Go with the same 1000-item seed, after the navigation and closet layout redesign.
The emulator's timing is **not comparable** with the phone's, so this run checks that things work
and does not replace the phone comparison.

| Check                                | Result                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------- |
| Tabs, Settings from the header, Back | All four tabs open; Settings opens from each header and Back returns to the tab        |
| Filters panel and count              | Collapsed by default; "Filters (2)" after Top and Summer; list sits directly below     |
| Add item, edit item, delete item     | Saved, found by search, renamed and deleted                                            |
| Outfit suggestion without location   | Outfit shown with a "search for your city" prompt                                      |
| Export of 1000 items                 | Share sheet shown after 3.4 s (closed without sharing)                                 |
| 200% text size                       | Closet, Filters panel and tab labels readable and not clipped after the label fix      |
| Scrolling, 3 passes of 24 swipes     | 1597 frames, 17 ms median, 18 ms at the 95th percentile, 26.6% over the 16.7 ms budget |

The scrolling line only shows that the emulator renders every frame at about one frame budget, which
points at its software graphics rather than the app. The earlier phone run (0 janky frames) was not
repeated for the redesign, so the "no worse than before" comparison in task 4.2 of
`redesign-navigation-and-closet-layout` is still to be done on the phone.

## Floating bar with live blur: trial on the Android emulator (not the release check)

Run on 2026-12-22 on the same emulator in Expo Go, SDK 58, with the 1000-item seed. A trial layout
(headless tabs, one blurred bar, gradient background) was compared with the previous text tabs in the
same session. Each pass is 6 swipes down and 6 up on the closet list.

| Check                        | Trial with blur                 | Previous layout                |
| ---------------------------- | ------------------------------- | ------------------------------ |
| Tabs switch, gradient shows  | Yes                             | Not applicable                 |
| Blur follows the list        | Yes                             | Not applicable                 |
| Frame time, median, 3 passes | 17, 17, 17 ms                   | 17, 17, 17 ms                  |
| Frame time, 95th percentile  | 18, 27, 18 ms                   | 18, 18, 18 ms                  |
| Janky frames                 | 40 of 123, 62 of 107, 68 of 102 | 39 of 122, 65 of 100, 67 of 99 |

The emulator is limited by its software graphics in both layouts, so this shows that the approach
works, not what blur costs. The comparison on the phone (task 1.2 of `glass-redesign`) is still to be
done, and decides whether Android keeps the blur or uses the solid bar.

## Finished glass design on the Android emulator (not the release check)

Checked by hand on 2026-12-22 on the same emulator in Expo Go with the 1000-item seed.

| Check                                                                | Result |
| -------------------------------------------------------------------- | ------ |
| Main screens in light and dark                                       | Pass   |
| Today, Closet and Outfits at 200% text (dark)                        | Pass   |
| Dark applies at once on Settings and is kept after a restart         | Pass   |
| System follows the device when it switches between light and dark    | Pass   |
| Bar hides with the keyboard; the last item scrolls clear of it       | Pass   |
| Add an item; suggest, wear and see it in History; export share sheet | Pass   |

Not done yet: scrolling, TalkBack and 200% text on the phone, and Reduce Transparency on iOS. The
Maestro flows (`add-item`, `export`, `suggest-and-rate-outfit`) were updated but **not run**, because
Maestro and an installed build of the app were missing. The hand check above follows the same main
steps but does not replace them.

## Finished glass design on the Android phone

Checked on 2026-12-22 on an Android 16 phone (1080 x 2400, 60 Hz) in Expo Go, a development build, with
real clothing photos (48 items, repeated to 1000 for scrolling). Each pass is 6 swipes down and 6 up.

| Closet list, 1000 items     | Blurred bar   | Solid bar |
| --------------------------- | ------------- | --------- |
| Janky frames                | 0 in all 3    | 0 in both |
| Frame time, median          | 16, 15, 16 ms | 10, 10 ms |
| Frame time, 95th percentile | 23, 21, 22 ms | 14, 13 ms |

The blur costs about 6 ms a frame but caused no janky frames, so Android keeps it. Appearance changes
apply at once and stay on Settings, and nothing is clipped at 200% text. Not done: the comparison with
the previous layout, and TalkBack.

## Maestro flows on the Android emulator

Run on 2026-12-27 with Maestro 2.14.0 on the Android Studio emulator (Medium Phone, API 37), against an
installed release build (x86_64, signed with the debug key). This checks that the flows work, not speed.

| Flow                      | Result | Time     |
| ------------------------- | ------ | -------- |
| `add-item`                | Pass   | 38 s     |
| `export`                  | Pass   | 46 s     |
| `suggest-and-rate-outfit` | Pass   | 1 m 45 s |

The first run failed because of the flows, not the app: the keyboard covered the Color field, Export
was below the fold in Settings, and the share sheet hid the export message. The flows now handle all
three. A later run failed because the emulator's real weather was 10 °C and the flow adds no outerwear,
so `suggest-and-rate-outfit` now declines the location and runs without weather. Not done: iOS, where `export` still needs a step that closes the share sheet.

## Automated checks

These run in CI and are not a substitute for the device checks above:

- Rule engine returns in under 300 ms for 500 active items (`__tests__/domain/engine-performance.test.ts`).
