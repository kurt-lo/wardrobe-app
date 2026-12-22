# Design

## Decisions

- **Variety is part of the engine.** The best 20 outfits were often one dress with 20 pairs of shoes. In varied mode a pairing is listed once, and one top, bottom or dress is used at most twice until the closet runs out of other choices. Scores and rules do not change.
- **When outfits are prepared:** on opening Today, on a new day, after 3 hours, and when the closet changed. Otherwise the ready ones are kept, so the grid does not move while the owner looks at it.
- **No automatic AI calls.** Preparing on every start would use up the daily limit and send item details without the owner asking. AI ranking runs only on Refresh.
- **Location is asked for late.** Preparing first checks that the closet can make an outfit at all, so a new user is not asked for their location over an empty closet.
- **Rejected outfits stay away for the day,** also after a restart, from the stored ratings. Refresh brings them back.
- **Small photos in the grid.** Ten outfits can show 60 photos, so the grid loads thumbnails and the opened outfit loads full photos.
- **One column from 150% text size,** because half a screen is too narrow for large names.
