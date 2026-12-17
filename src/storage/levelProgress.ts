import type { EggKind, Level } from '../game/levels.ts'
import { eggForLevel } from '../game/levels.ts'
import { grantSearchPass, hasSearchPass } from './searchPass.ts'
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>
export function normalBeaten(passKey: string, storage: Storage = localStorage) {
  try { return storage.getItem(`${passKey}:normal-beaten`) === 'true' } catch { return false }
}
export function savedEggKind(passKey: string, storage: Storage = localStorage): EggKind {
  try { return storage.getItem(`${passKey}:egg-kind`) === 'rare' ? 'rare' : 'common' } catch { return 'common' }
}
export function recordLevelWin(passKey: string, level: Level, storage: Storage = localStorage): EggKind {
  if (level === 'hard' && !normalBeaten(passKey, storage)) throw new Error('Beat Normal before Hard.')
  if (level === 'normal') storage.setItem(`${passKey}:normal-beaten`, 'true')
  // A second tab winning cannot change the type of an already earned trip.
  if (hasSearchPass(passKey, storage)) return savedEggKind(passKey, storage)
  const kind = eggForLevel(level)
  storage.setItem(`${passKey}:egg-kind`, kind)
  grantSearchPass(passKey, storage)
  return kind
}
