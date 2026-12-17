import type { PawTier } from '../game/target-round.ts'
import { assetUrl } from '../game/asset-url.ts'

// Art paths for the goblin round, kept out of the component files so
// they only export components.

// Paw-print stamps, one per pet (tiers map one-to-one to pets).
const PAW_ART: Record<PawTier, string> = {
  Starter: 'dog', Common: 'cat', Uncommon: 'giraffe', Rare: 'elephant', Epic: 'whale', Legendary: 'lion', Mythic: 'dragon',
}
export const pawSrc = (tier: PawTier) => assetUrl(`/assets/paws/${PAW_ART[tier]}.png`)

// Goblin sprites: three variants, each with appear/idle/hit/escape art.
export const GOBLIN_VARIANTS = ['moss', 'plum', 'teal'] as const
export type GoblinVariant = (typeof GOBLIN_VARIANTS)[number]
export type GoblinState = 'appear' | 'idle' | 'hit' | 'escape'
export const goblinVariant = (id: number): GoblinVariant => GOBLIN_VARIANTS[id % GOBLIN_VARIANTS.length]!
export const goblinSrc = (variant: GoblinVariant, state: GoblinState) => assetUrl(`/assets/goblins/${variant}-${state}.png`)

export const ROUND_ART = [
  ...GOBLIN_VARIANTS.flatMap(v => (['appear', 'idle', 'hit', 'escape'] as const).map(s => goblinSrc(v, s))),
  ...(Object.keys(PAW_ART) as PawTier[]).map(pawSrc),
]
