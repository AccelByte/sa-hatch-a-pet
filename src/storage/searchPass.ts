// A passed goblin round earns one search chance, saved per player so
// a reload keeps it. It is shared by every tab (one pass, one trip): passing in
// two tabs still saves a single pass, and the meadow trip's cross-tab lock
// stops one pass from funding two trips. Like the searches, it is a
// client-enforced prototype gate, not reward state; AGS still awards the egg.
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>
type SavedPass = { version: 1; earnedAt: string }

export const searchPassKey = (config: { baseUrl: string; clientId: string; namespace: string }, userId: string) =>
  `hap:search-pass:v1:${encodeURIComponent(config.baseUrl)}:${config.clientId}:${config.namespace}:${userId}`

// Unreadable or corrupt storage means "no pass": the player can play another round.
export function hasSearchPass(key: string, storage: Storage | undefined = globalThis.localStorage): boolean {
  try {
    const value = JSON.parse(storage?.getItem(key) ?? 'null') as Partial<SavedPass> | null
    return value?.version === 1 && typeof value.earnedAt === 'string'
  } catch { return false }
}

// Throws when the browser can't save it, so the screen can say so instead of
// pretending a search was earned.
export function grantSearchPass(key: string, storage: Storage = globalThis.localStorage, now = new Date()) {
  if (hasSearchPass(key, storage)) return
  storage.setItem(key, JSON.stringify({ version: 1, earnedAt: now.toISOString() } satisfies SavedPass))
}

// Called once the trip's egg is confirmed by AGS. Safe to repeat.
export function spendSearchPass(key: string, storage: Storage | undefined = globalThis.localStorage) {
  try { storage?.removeItem(key) } catch { /* a stale pass only skips one round */ }
}
