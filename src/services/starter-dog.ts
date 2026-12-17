import type { AgsConfig } from '../config/ags.ts'
import dog from '../config/starter-dog.json'
import { listEntitlements, type PlayerSession } from './ags.ts'
import { mapCollection, type CollectionSnapshot } from './collection.ts'

type Lock = <T>(name: string, work: () => Promise<T>) => Promise<T>
type Options = { lock?: Lock; wait?: (ms: number) => Promise<void>; pollAttempts?: number }

export type StarterDogResult =
  | { status: 'owned'; collection: CollectionSnapshot }
  | { status: 'pending'; reason: 'requested' | 'unavailable' }

class StarterDogError extends Error {
  constructor(message: string, public readonly status?: number) { super(message); this.name = 'StarterDogError' }
}
const object = (value: unknown) => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
const counter = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0

/** Makes sure the player owns the starter Dog.
 * If the Dog is missing, nudges the client-writable `hap-starter-dog` statistic
 * up by one; a native Reward capped at one per player grants the Dog. Repeats,
 * retries and other tabs can only re-trigger a capped reward, never a second Dog.
 * It never throws: the game uses the Dog as the active pet regardless, so a slow
 * or failed grant must not block play. A missing Dog is requested again next login.
 */
export function createStarterDogService(config: AgsConfig, session: PlayerSession, options: Options = {}) {
  const lock: Lock = options.lock ?? ((name, work) => {
    if (!globalThis.navigator?.locks) throw new StarterDogError('This browser cannot coordinate the starter grant.')
    return navigator.locks.request(name, work)
  })
  const wait = options.wait ?? (ms => new Promise(resolve => setTimeout(resolve, ms)))
  const pollAttempts = options.pollAttempts ?? 6
  const key = `hap:starter-dog:v1:${encodeURIComponent(config.baseUrl)}:${config.namespace}:${session.userId}`
  const ns = encodeURIComponent(config.namespace)
  const user = encodeURIComponent(session.userId)
  const stat = encodeURIComponent(dog.statCode)

  async function request(path: string, method = 'GET', body?: unknown): Promise<unknown> {
    const response = await fetch(`${config.apiUrl}${path}`, {
      method,
      headers: { Accept: 'application/json', Authorization: `Bearer ${session.accessToken}`, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new StarterDogError('Starter Dog request failed.', response.status)
    return response.status === 204 ? null : response.json()
  }
  async function readCounter(): Promise<number | null> {
    const body = object(await request(`/social/v1/public/namespaces/${ns}/users/me/statitems?statCodes=${stat}&limit=10&offset=0`))
    if (!body || !Array.isArray(body.data)) throw new StarterDogError('Invalid starter counter response.')
    if (body.data.length === 0) return null
    const row = object(body.data[0])
    if (body.data.length !== 1 || !row || row.statCode !== dog.statCode || row.userId !== session.userId || !counter(row.value)) {
      throw new StarterDogError('Invalid starter counter.')
    }
    return row.value
  }
  const collection = async () => mapCollection(await listEntitlements(config, session, AbortSignal.timeout(10_000)), session.userId)

  async function ensureUnlocked(): Promise<StarterDogResult> {
    let owned = await collection()
    if (owned.starterDog) return { status: 'owned', collection: owned }
    let value = await readCounter()
    if (value === null) {
      try { await request(`/social/v1/public/namespaces/${ns}/users/${user}/stats/${stat}/statitems`, 'POST') } catch (error) {
        // Another tab may have created the zero-value item first.
        if (!(error instanceof StarterDogError) || error.status !== 409) throw error
      }
      value = (await readCounter()) ?? 0
    }
    try {
      await request(`/social/v2/public/namespaces/${ns}/users/${user}/stats/${stat}/statitems/value`, 'PUT', { updateStrategy: 'MAX', value: value + 1 })
    } catch (error) {
      // A lost response may still have triggered the reward, so check ownership anyway.
      if (error instanceof StarterDogError && (error.status === 401 || error.status === 403)) throw error
    }
    for (let attempt = 0; attempt < pollAttempts; attempt++) {
      await wait(1000)
      owned = await collection()
      if (owned.starterDog) return { status: 'owned', collection: owned }
    }
    return { status: 'pending', reason: 'requested' }
  }

  return {
    ensure: async (): Promise<StarterDogResult> => {
      try { return await lock(key, ensureUnlocked) } catch { return { status: 'pending', reason: 'unavailable' } }
    },
  }
}
