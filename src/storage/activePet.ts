// The active pet is a per-player preference in this browser, not
// reward state. Unavailable or corrupt storage just means "use the Dog".
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>
const key = (userId: string) => `hap:active-pet:v1:${userId}`

export function readActivePet(userId: string, storage: Storage | undefined = globalThis.localStorage): string | undefined {
  try {
    const value: unknown = JSON.parse(storage?.getItem(key(userId)) ?? 'null')
    const name = value && typeof value === 'object' ? (value as { name?: unknown }).name : undefined
    return typeof name === 'string' ? name : undefined
  } catch { return undefined }
}

export function saveActivePet(userId: string, name: string, storage: Storage | undefined = globalThis.localStorage) {
  try { storage?.setItem(key(userId), JSON.stringify({ name })) } catch { /* preference only */ }
}
