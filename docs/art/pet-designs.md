# Prototype pet designs

The design baseline follows the established concept direction, with the Dragon corrected to light green.

## Reference and names

[Concept sheet v2](pet-concepts-v2.png) is the visual source of truth. Preserve its original characters when producing individual assets. The temporary SVG portraits in the collection screen are implementation placeholders, not the production art reference.

Display names stay **Cat, Giraffe, Elephant, Whale, Lion, Dragon**. No individual nicknames are needed for this species-count prototype. Existing catalog names, SKUs, item IDs, and rarity values remain unchanged.

## Character designs

| Display name | Rarity / loot-box weight | Colors | Required distinguishing features |
| --- | --- | --- | --- |
| Cat | Common / 40 (Common Egg) | Warm cream body, muted peach patches, pink inner ears | Rounded triangular ears, two short whiskers per cheek, cream muzzle, peach nose, tiny front paws, curled side tail. Preserve the peach forehead patches and scattered body patches. |
| Giraffe | Uncommon / 25 (Common Egg) | Butter yellow body, caramel spots, cream muzzle and belly, peach inner ears | Slightly taller pear-shaped body, two short ossicones with rounded brown tips, broad ears, irregular rounded spots, small hooves, thin side tail with a brown tuft. No realistic long neck. |
| Elephant | Rare / 15 (Common Egg) | Soft blue-gray body, peach inner ears, cream belly | Broad round ears, short trunk curled toward the viewer's right, small rounded feet with cream toe marks, tiny side tail. No tusks. |
| Whale | Epic / 10 (Rare Egg) | Dusty sky-blue body, cream lower belly, peach cheeks | Wide rounded body, two small front/side flippers, raised tail fluke on the viewer's right, tiny two-lobed water spout. Gentle curved smile; no teeth. |
| Lion | Legendary / 7 (Rare Egg) | Peach-gold body, caramel mane, cream muzzle and belly, peach inner ears | Rounded scalloped mane around a smaller face, little round ears within the mane, small paws, curved side tail with a caramel tuft. No crown or aggressive expression. |
| Dragon | Mythic / 3 (Rare Egg) | **Light sage green body**, cream belly, cream horns and wing membranes, slightly darker sage accents | Two short rounded horns, small wings extending on both sides, soft head/back spikes, tiny limbs, curled side tail with rounded spikes. Friendly smile. Keep the green body visibly lighter than its accents. |

Rarity does not recolor characters. Communicate rarity with interface text and badges outside the artwork. Dragon stays light green in every context.

## Shared construction

- Soft stuffed oval/pear shapes, rounded extremities, short limbs, and simple embroidered-looking facial features.
- Mostly front-facing pose, with side tails as in the reference; keep both eyes visible and faces at a comparable height.
- Dark warm-brown eyes and mouths, subtle peach blush, a calm smiling expression. No accessories or species-specific scene props.
- Gentle upper-left lighting, restrained plush/fabric texture, and soft volume. Texture must not overwhelm eyes, mouths, or silhouettes at small sizes.
- Match the concept sheet's warm palette. Do not sample its cream paper background into transparent cutout edges.
- Giraffe can be slightly taller, Whale slightly wider, and Lion/Elephant wider around mane/ears. Balance their perceived size rather than stretching every body into the same outline.

## Asset specification

Produce one individual transparent PNG per species. Use a square 1024 × 1024 master canvas with the full character inside an approximately 80–85% safe area, centered horizontally and sharing a baseline near 90% canvas height. Keep wings, ears, horns, tail, and spout inside the safe area; never crop them to fill the frame.

Runtime path: `public/assets/pets/<species>.png`. Silhouettes are derived in code from each portrait's alpha (see below), not stored as separate files.

Use the same portrait for collection and reveal. Keep labels, counts, question marks, rarity badges, and reveal effects in the UI, not baked into the image. Silhouettes should be a single muted neutral shape with transparent surroundings, retaining species features but no internal face or texture.

## Production acceptance checklist

- All six match the reference and character table; Dragon is unmistakably light green.
- At 96 px, each species is recognizable by silhouette; at 160 px, eyes and mouth remain clear.
- At reveal size, no blurry edges, accidental extra limbs, disconnected features, or inconsistent lighting.
- Shared framing and baseline work together in a six-card grid, without cropping or unnatural scaling.
- Inspect transparency against cream, sage, white, and dark backgrounds: no paper rectangle or pale edge halo.
- Text and counts remain accessible HTML; portraits are decorative where the adjacent name identifies the pet.

## Delivered assets

Six production portraits are at `public/assets/pets/{cat,giraffe,elephant,whale,lion,dragon}.png`. Generated using the built-in image tool with concept sheet v2 as reference; exact prompts are saved in `pet-prompts.json`. Original generated outputs were copied without destructive editing.

Export adjustment: the tool returned 1254 × 1254 RGBA PNGs instead of the requested 1024 × 1024. All have verified transparent and opaque alpha values. Framing is controlled through a shared square, contain-fit component. The images total approximately 10 MB; optimized delivery variants remain a future performance improvement.

Silhouette adjustment: instead of maintaining six additional silhouette PNGs, `PetPortrait.tsx` uses each portrait's alpha as a CSS mask filled with muted sage-gray. This produces an exact matching silhouette without an extra download or mismatched edge. Question marks remain separate UI text.

Visual review: all six inspected on cream, sage, white, and dark backgrounds at 160 px, with portrait and silhouette samples at 96 px. Faces and species outlines remain readable; no rectangular paper background; no obvious halo at these display sizes. Light-green Dragon confirmed. The original high-resolution images were also inspected from generator output.

The shared portrait component uses the production PNGs for owned pets and alpha masks for undiscovered slots.

## Starter Dog

The Dog is every player's starter, not a hatchable species. Its portrait is deliberately **simpler and lower in detail** than the six hatched pets, so hatched pets feel like an upgrade. It keeps the shared plush construction: front-facing, side tail on the viewer's right, warm-brown embroidered features, peach blush and upper-left lighting.

| Display name | Tier | Colors | Required distinguishing features |
| --- | --- | --- | --- |
| Dog | Starter | Biscuit-tan body, chocolate ears, caramel eye patch, cream muzzle and belly | Floppy rounded ears with stitched edges, a patch over the viewer's right eye, dark nose, small pink tongue, front paws with toe stitches, upward-curled tail with a cream tip |

Source: `dog-draft.svg`; export: `public/assets/pets/dog.png` (1254 × 1254 RGBA, same framing as the six pets).
