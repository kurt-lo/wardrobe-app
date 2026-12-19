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

## Automated checks

These run in CI and are not a substitute for the device checks above:

- Rule engine returns in under 300 ms for 500 active items (`__tests__/domain/engine-performance.test.ts`).
