# Proposal

## Why

A suggested outfit is shown only as a list of names, so the owner has to imagine how it looks. The photos are already on the device. Seeing the clothes together is the point of the suggestion.

## What Changes

- Today shows one combined picture of the suggested outfit, built from the photos of its items: top and bottom (or dress), shoes, and outerwear and accessories when the outfit has them.
- The item names stay as text under the picture.
- An item without a photo keeps its place in the picture and shows its name.

Out of scope: cutting clothes out of their photo background, and the rest of the photos change (closet grid, item details sheet).

## Capabilities

### New Capabilities
- `outfit-picture`: how the items of an outfit are shown together as one picture.

### Modified Capabilities

None.

## Impact

- New layout function in `domain/` and a new component used by the suggestion screen. No new dependency, database change or network request.
