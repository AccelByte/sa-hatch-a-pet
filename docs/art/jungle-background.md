# Jungle search background

Status: delivered and integrated (2026-10-02). Both opaque RGB exports have the requested dimensions.

The search scene moves from the meadow to a **cozy storybook jungle**. The existing transparent search sprites (`public/assets/meadow/bush.png`, `log.png`, `flowers.png`) stay. The new backgrounds must leave clear, flat ground where each sprite will sit, so the spots look like part of the scene on both phone and desktop.

## Deliverables

| File | Size | Used for |
| --- | --- | --- |
| `public/assets/jungle/background-wide.png` | 1536 × 1024, opaque | Tablet and desktop (wider than 760 px) |
| `public/assets/jungle/background-tall.png` | 1024 × 1536, opaque | Phones (760 px and narrower) |

Generate both from the prompts below in the same session and style. The exact prompts used are saved in `docs/art/jungle-prompts.json`.

## Spot zones

Coordinates are percentages of the image (x from the left, y from the top). "Ground" is where the sprite's base sits. Each zone needs clear, fairly flat ground of about the width shown and a little empty space underneath for the spot's label.

| Spot | Wide image: ground centre, width | Tall image: ground centre, width |
| --- | --- | --- |
| Berry bush | x 24%, y 76%; 20% wide | x 30%, y 40%; 40% wide |
| Hollow log | x 50%, y 86%; 24% wide | x 68%, y 63%; 44% wide |
| Flower patch | x 76%, y 76%; 20% wide | x 32%, y 86%; 40% wide |

The tall image zig-zags the three spots down the screen so each is large enough to tap on a phone.

## Prompt — wide

> Use case illustration-story. Production background for the cozy Hatch a Pet web game. Wide landscape 1536x1024. Softly painted storybook jungle clearing with subtle paper grain, gentle and inviting, not dark or dense. Upper 40%: soft canopy of large rounded tropical leaves, a few hanging vines and gentle light shafts from the upper left onto a warm pale-cream sky glimpse. Middle: rounded storybook trees and big monstera, fern and palm leaves at the left and right edges, kept quieter and lower contrast than the foreground. Lower half: a sunny mossy jungle floor with three clear, fairly flat, uncluttered patches of ground for separately overlaid objects: one at about 24% across and 76% down, one at about 50% across and 86% down (the nearest, slightly larger), and one at about 76% across and 76% down. Keep a little empty ground beneath each patch for a text label. Palette: sage and leaf greens with cream, butter yellow, peach and lavender accents, matching an original plush-adjacent storybook world. Soft diffuse upper-left daylight. No animals, monsters, eggs, bushes, logs, fallen trunks, flower patches, mushrooms or rocks in the three ground patches. No UI, paths with arrows, text, borders, letters or watermark. Crops gracefully at the edges.

## Prompt — tall

> Use case illustration-story. Production background for the cozy Hatch a Pet web game. Tall portrait 1024x1536, the same cozy storybook jungle clearing and style as the wide version: subtle paper grain, gentle and inviting, not dark or dense. Top 25%: soft canopy of large rounded tropical leaves, hanging vines and gentle light shafts from the upper left. A mossy jungle floor descends the image in soft tiers, with three clear, fairly flat, uncluttered ground patches for separately overlaid objects: one at about 30% across and 40% down, one at about 68% across and 63% down, and one at about 32% across and 86% down. Keep a little empty ground beneath each patch for a text label. Big monstera, fern and palm leaves frame the left and right edges, quieter and lower contrast than the ground patches. Palette: sage and leaf greens with cream, butter yellow, peach and lavender accents. Soft diffuse upper-left daylight. No animals, monsters, eggs, bushes, logs, fallen trunks, flower patches, mushrooms or rocks in the three ground patches. No UI, text, borders, letters or watermark.

## Acceptance checks

- Each image matches the plush storybook style of the pets, egg and goblins, with no dark or scary tone.
- The three ground zones are clear in both images. Bush, log and flower sprites placed on them look grounded, not floating.
- Spot labels and "Searched" tags stay readable over the background. Axe contrast passes on the label pills.
- Phone (320, 375 px) and desktop (768, 1280 px) layouts show all three spots without horizontal scroll, and each spot is a tap target of at least 44 × 44 px.
- The meadow images are kept until the jungle images are accepted.

## Naming (decided 2026-09-30)

Keep the existing names: the screen text stays "Morning in Clover Meadow" and the navigation stays "Meadow", even with the jungle artwork.

## Delivered placement and verification — 2026-10-02

The generated clearing locations take precedence over the original planned coordinates, per the user's request to blend the objects naturally into the background. The full image is displayed at its native aspect ratio (3:2 wide, 2:3 tall), without cropping or stretching.

| Spot | Wide x / ground y / width | Tall x / ground y / width |
| --- | --- | --- |
| Bush | 23% / 73% / 18% | 29% / 47% / 34% |
| Log | 51% / 82% / 23% | 67% / 62% / 40% |
| Flowers | 78% / 73% / 18% | 32% / 82% / 34% |

Existing PNGs are preserved. CSS compensates for their transparent bottom padding (12%, 18%, 11%), softens saturation and contrast, and adds subtle contact shadows. Labels and searched badges have stable positions below the art, so searching does not shift the scene. The previous meadow background remains in use for the goblin start scene.

Built-in image generation produced both backgrounds. Exact prompts and the tall image's wide-image reference are recorded in `jungle-prompts.json`.

The real `MeadowView` and `SearchSpot` components were checked without a backend at 320, 375, 768, and 1280 px, with reduced motion enabled: no horizontal overflow; every target, label, and searched badge inside the scene; smallest target 93 × 93 px; keyboard focus reaches the first spot; phone taps and desktop clicks reach all three searched states; zero axe WCAG A/AA and best-practice violations. This verifies presentation only, not the live reward flow.
