export const PETS = [
  { species: 'Cat', rarity: 'Common', egg: 'common', weight: 40, hatchPercent: 50, tone: 'peach' },
  { species: 'Giraffe', rarity: 'Uncommon', egg: 'common', weight: 25, hatchPercent: 31.25, tone: 'butter' },
  { species: 'Elephant', rarity: 'Rare', egg: 'common', weight: 15, hatchPercent: 18.75, tone: 'sky' },
  { species: 'Whale', rarity: 'Epic', egg: 'rare', weight: 10, hatchPercent: 50, tone: 'blue' },
  { species: 'Lion', rarity: 'Legendary', egg: 'rare', weight: 7, hatchPercent: 35, tone: 'gold' },
  { species: 'Dragon', rarity: 'Mythic', egg: 'rare', weight: 3, hatchPercent: 15, tone: 'mint' },
] as const

export type PetSpecies = typeof PETS[number]['species']

// This is reference/configuration data. The browser never selects hatch outcomes.
// Each egg is its own AGS loot box: `weight` is the configured loot-box weight, and
// `hatchPercent` is the resulting chance within that pet's egg (each egg totals 100).
