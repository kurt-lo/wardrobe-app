# Performance measurements

Targets come from the `app-quality` spec. Each result is recorded here by the person who ran the
check on the reference device. Nothing below has been measured yet.

## Reference device

| Field        | Value                                   |
| ------------ | --------------------------------------- |
| Device model | _not chosen yet_                        |
| OS version   |                                         |
| Build        | Release build (not a development build) |

## Cold start: closet interactive within 2 s with 500 items

How to measure: install a release build, seed 500 items (see the release checklist), force-quit the
app, launch it, and time from the tap on the icon until the closet list responds to a scroll or tap.
Record the median of 5 launches.

| Date           | App version | Launches (s) | Median (s) | Result |
| -------------- | ----------- | ------------ | ---------- | ------ |
| _not measured_ |             |              |            |        |

## Scrolling: at least 55 fps with 1000 items

How to measure: see the release checklist. Record the lowest of 3 passes.

| Date           | App version | Frame rate (fps) | Thumbnails used | Result |
| -------------- | ----------- | ---------------- | --------------- | ------ |
| _not measured_ |             |                  |                 |        |

## Indicative run in Expo Go (not the release check)

Run on 2026-12-20 on an Infinix X6885 (Infinix HOT 60 Pro), Android 16, with the app running inside
Expo Go from the development server, not a release build. It used 1000 generated items with JPEG
thumbnails, started with `EXPO_PUBLIC_PERF_SEED=1000` (its own `wardrobe-perf.db`, so the real
closet is untouched). A development build is slower than a release build, so these numbers are a
rough guide and do **not** satisfy the targets above. Tasks 9.3 and 9.4 stay open until the
release-build checks are recorded.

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

## Automated checks

These run in CI and are not a substitute for the device checks above:

- Rule engine returns in under 300 ms for 500 active items (`__tests__/domain/engine-performance.test.ts`).
