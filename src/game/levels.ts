export type Level = 'normal' | 'hard'
export type EggKind = 'common' | 'rare'
export const eggForLevel = (level: Level): EggKind => level === 'hard' ? 'rare' : 'common'
export const eggName = (kind: EggKind) => kind === 'rare' ? 'Rare Egg' : 'Common Egg'
export const EGG_PETS = { common: ['Cat', 'Giraffe', 'Elephant'], rare: ['Whale', 'Lion', 'Dragon'] } as const
export const HARD_ROUND = { passHits: 18, goblinCount: 28, spawnIntervalMs: 1000, lifetimeMs: 1800, respawnDelayMs: 350 }
