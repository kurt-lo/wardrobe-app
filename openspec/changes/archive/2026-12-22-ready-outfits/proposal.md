# Proposal

## Why

Today makes the owner tap Suggest outfit and then shows one outfit at a time. The owner wants the outfits to be there already, all at once, and only to look and pick.

## What Changes

- The app opens on Today, with about 10 outfits ready in a two-column grid of pictures. Nothing has to be tapped first.
- The outfits are varied: each has a different top and bottom, or a different dress.
- The Workout, Casual, Work and Formal chips filter the outfits at once.
- Tapping an outfit opens it large, with its names and the wear, favorite and reject actions.
- The Suggest outfit button is replaced by a small Refresh button.
- Preparing outfits automatically never uses an AI call. With an AI key, Refresh still asks the AI to rank.

Out of scope: changing how accessories are chosen, and AI-made pictures. The owner decided against both.

## Capabilities

### New Capabilities
- `ready-outfits`: outfits that are prepared without asking, their variety, filters and grid.

### Modified Capabilities
- `outfit-feedback`: the outfit actions apply to the outfit that was opened.

## Impact

- `domain/outfit-engine.ts` gains a varied mode; the feedback store gains automatic preparation; Today becomes the `/` route and Closet moves to `/closet`. No new dependency or stored data.
