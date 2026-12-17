# Meadow and search-spot artwork

Generated with the built-in image tool; exact prompts are in `meadow-prompts.json`.

## Files

- `public/assets/meadow/background.png`: 1536 × 1024 RGB storybook meadow; quiet clearing supports separately positioned search objects.
- `public/assets/meadow/bush.png`: 1254 × 1254 RGBA berry bush.
- `public/assets/meadow/log.png`: 1254 × 1254 RGBA hollow log.
- `public/assets/meadow/flowers.png`: 1254 × 1254 RGBA flower patch.

All three object images have verified transparent and opaque alpha values. Original outputs were copied without destructive editing; keep them for future optimized delivery exports. UI labels are separate from artwork.

The search scene now uses the [jungle background](jungle-background.md). These three object sprites are still used on it, and the meadow background remains for the goblin start scene.

## Integration and searched states

`SearchSpot.tsx` renders each independent asset with its accessible label. A searched spot is disabled and receives muted saturation, reduced image opacity, a bordered panel, and a checkmark plus “Searched” text. The CSS treatment reuses the same image rather than maintaining duplicate raster variants. Identity remains readable and the state does not rely on color alone.

The mobile breakpoint stacks the three spots with contain-fit images; the background uses a centered cover crop. Searching only records progress in the browser. Eggs are granted through the native Statistics/Rewards flow, never locally.

## Verification

Ready and searched compositions were inspected without signing in or changing ownership. All three sprites were checked against the meadow: labels and checkmarks are readable, and no sprite shows an opaque rectangle.
