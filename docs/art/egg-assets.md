# Mystery egg and hatch effects

A neutral cream mystery egg with peach, sage, yellow, and lavender spots. The matching cracked state preserves the egg outline and spot placement, adding a closed zigzag fracture without exposing a pet or suggesting rarity.

| Asset | Format | Use |
| --- | --- | --- |
| `public/assets/egg/mystery.png` | 1254 × 1254 RGBA | Intact owned egg |
| `public/assets/egg/cracked.png` | 1254 × 1254 RGBA | Cracked shell presentation |
| `public/assets/egg/sparkles.svg` | Scalable transparent SVG | Separate decorative hatch overlay |

The PNGs were generated with built-in image generation, with the intact sprite used as the cracked-state reference. Exact prompts are saved in `egg-prompts.json`. Sparkles are code-native SVG. Generated PNGs are preserved without raster post-processing.

`src/components/EggArtwork.tsx` exposes intact/cracked phases and an optional sparkle overlay. It is presentation-only and decorative to assistive technology; its caller must supply status announcements. It does not select species, grant rewards, or advance gameplay. The hatch flow shows it only after AGS confirms the egg, and animation respects reduced-motion settings.

## Verification

- Both PNGs have verified transparent alpha channels.
- Intact, cracked, and sparkle states were inspected at large and 96 px sizes, and on a dark background.
- Browser inspection confirmed matching outlines, readable silhouettes, and the separate sparkle overlay.
