// The "No timer" choice is a per-browser preference, not game state.
// Storage can be unavailable (private mode, blocked site data), so reads fall
// back to the timed round and failed writes are ignored.
const KEY = 'hap:round-settings:v1'
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

export function readNoTimer(storage: Storage | undefined = globalThis.localStorage): boolean {
  try {
    const value: unknown = JSON.parse(storage?.getItem(KEY) ?? 'null')
    return Boolean(value && typeof value === 'object' && (value as { noTimer?: unknown }).noTimer === true)
  } catch { return false }
}

export function saveNoTimer(noTimer: boolean, storage: Storage | undefined = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify({ noTimer })) } catch { /* preference only */ }
}
