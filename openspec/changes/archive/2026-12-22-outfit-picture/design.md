# Design

## Decisions

- **Drawn live, not saved as an image.** The picture is a set of photo tiles inside one rounded frame. Nothing is written to storage, and an edited photo shows at once.
- **Layout is pure domain code.** `outfitPictureLayout` returns two columns and an aspect ratio. The clothes that carry the outfit go on the left, top above bottom. The right column runs head to toe: accessories, outerwear, shoes. With only a top, bottom and shoes, the shoes go under the top and the bottom fills the right column, so no photo is stretched into a thin strip.
- **Full photo, not the 300 px thumbnail.** A tile can be over 500 px wide on a phone. At most six photos load, and one outfit shows at a time.
- **Photos fill their tile and are cropped at the edges.** Real backgrounds differ, so filled tiles read as one picture better than photos with gaps around them.

## Risks

- Cropping can hide the edge of a garment. The tile shapes stay close to a portrait photo to limit it.
- A photo file can be missing. The tile then falls back to the item's name.
