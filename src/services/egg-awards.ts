import type { EggKind } from '../game/levels.ts'
import type { AgsConfig } from '../config/ags.ts'
import awards from '../config/egg-awards.json'
import { listEntitlements, type PlayerSession } from './ags.ts'
import { mapCollection, type CollectionSnapshot } from './collection.ts'

type PendingTrip = {
  version: 1
  userId: string
  namespace: string
  tripId: string
  target: number
  phase: 'pending' | 'ready'
}
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>
type Lock = <T>(name: string, work: () => Promise<T>) => Promise<T>
type Options = { eggKind?: EggKind; storage?: Storage; lock?: Lock; wait?: (ms: number) => Promise<void> }

export type EggAwardResult =
  | { status: 'egg-ready'; collection: CollectionSnapshot }
  | { status: 'pending'; reason: 'award-unconfirmed' | 'connection'; target: number }

export class EggAwardError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message)
    this.name = 'EggAwardError'
  }
}

function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
}
function counter(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

// No fallback to an unsafe read/write localStorage mutex: unsupported browsers
// must show an error rather than accidentally send simultaneous trip updates.
const browserLock: Lock = (name, work) => {
  if (!globalThis.navigator?.locks) throw new EggAwardError('This browser cannot coordinate meadow trips across tabs.')
  return navigator.locks.request(name, work)
}

/** The meadow calls completeTrip only once the trip's egg spot is found.
 * Recovery never resends a statistic write. An egg-ready result proves usable
 * ownership, not which event granted it. Tokens are never persisted here.
 */
export function createEggAwardService(config: AgsConfig, session: PlayerSession, options: Options = {}) {
  if (config.namespace !== awards.namespace) throw new EggAwardError('Egg-award namespace mismatch.')
  if (!session.userId || !session.accessToken) throw new EggAwardError('Sign in before requesting an egg.')
  const eggKind = options.eggKind ?? 'common'
  const statCode = eggKind === 'rare' ? awards.rareStatCode : awards.statCode
  const countEggs = (c: CollectionSnapshot) => eggKind === 'rare' ? c.rareEggCount ?? 0 : c.commonEggCount ?? c.eggCount
  const storage = options.storage ?? globalThis.localStorage
  const lock = options.lock ?? browserLock
  const wait = options.wait ?? (ms => new Promise(resolve => setTimeout(resolve, ms)))
  const key = `hap:egg-award:v1:${encodeURIComponent(config.baseUrl)}:${config.clientId}:${config.namespace}:${session.userId}${eggKind === 'rare' ? ':rare' : ''}`
  const ns = encodeURIComponent(config.namespace)
  const user = encodeURIComponent(session.userId)
  const stat = encodeURIComponent(statCode)
  const itemPath = `/social/v1/public/namespaces/${ns}/users/${user}/stats/${stat}/statitems`

  async function request(path: string, method = 'GET', body?: unknown): Promise<unknown> {
    const response = await fetch(`${config.apiUrl}${path}`, {
      method,
      headers: { Accept: 'application/json', Authorization: `Bearer ${session.accessToken}`, 'Content-Type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new EggAwardError('Egg service request failed.', response.status)
    return response.status === 204 ? null : response.json()
  }
  async function readCounter(): Promise<number | null> {
    const body = object(await request(`/social/v1/public/namespaces/${ns}/users/me/statitems?statCodes=${stat}&limit=100&offset=0`))
    if (!body || !Array.isArray(body.data)) throw new EggAwardError('Invalid trip counter response.')
    const paging = body.paging === undefined ? {} : object(body.paging)
    if (!paging || (paging.next !== undefined && paging.next !== null && paging.next !== '')) throw new EggAwardError('Incomplete trip counter response.')
    if (body.data.length === 0) return null
    if (body.data.length !== 1) throw new EggAwardError('Conflicting trip counters.')
    const row = object(body.data[0])
    if (!row || row.statCode !== statCode || row.namespace !== config.namespace || row.userId !== session.userId || !counter(row.value)) {
      throw new EggAwardError('Invalid trip counter ownership or value.')
    }
    return row.value
  }
  async function collection(): Promise<CollectionSnapshot> {
    // Existing pagination and ownership validation. No automatic login/write retry.
    return mapCollection(await listEntitlements(config, session, AbortSignal.timeout(10_000)), session.userId)
  }
  function load(): PendingTrip | null {
    const raw = storage.getItem(key)
    if (raw === null) return null
    let row: Record<string, unknown> | undefined
    try { row = object(JSON.parse(raw)) } catch { /* fail closed below */ }
    if (!row || row.version !== 1 || row.userId !== session.userId || row.namespace !== config.namespace ||
      typeof row.tripId !== 'string' || !row.tripId || !counter(row.target) || row.target < 1 ||
      (row.phase !== 'pending' && row.phase !== 'ready')) throw new EggAwardError('Saved trip needs recovery; no new trip was submitted.')
    return row as PendingTrip
  }
  function save(trip: PendingTrip) { storage.setItem(key, JSON.stringify(trip)) }
  function authFailure(error: unknown) {
    const status = object(error)?.status
    return status === 401 || status === 403
  }
  async function reconcile(trip: PendingTrip): Promise<EggAwardResult> {
    let reason: 'connection' | 'award-unconfirmed' = 'award-unconfirmed'
    // Bounded checks; timeout leaves the saved trip intact. A later recovery
    // starts another read-only check, never a new increment or MAX write.
    for (const delay of [0, 500, 1000, 2000, 4000]) {
      if (delay) await wait(delay)
      try {
        const value = await readCounter()
        const owned = await collection()
        if (value !== null && value >= trip.target && countEggs(owned) > 0) {
          save({ ...trip, phase: 'ready' })
          return { status: 'egg-ready', collection: owned }
        }
        reason = 'award-unconfirmed'
      } catch (error) {
        if (authFailure(error)) throw error
        reason = 'connection'
      }
    }
    return { status: 'pending', reason, target: trip.target }
  }

  return {
    completeTrip: () => lock(key, async (): Promise<EggAwardResult> => {
      const pending = load()
      if (pending) return reconcile(pending)
      let value = await readCounter()
      const owned = await collection()
      // The normal loop hatches existing eggs before beginning another trip.
      if (countEggs(owned) > 0) return { status: 'egg-ready', collection: owned }
      if (value === null) {
        try { await request(itemPath, 'POST') } catch (error) {
          // Another client may have created the zero-value item. Read it back.
          if (!(error instanceof EggAwardError) || error.status !== 409) throw error
        }
        value = await readCounter()
        if (value === null) throw new EggAwardError('Trip counter creation was not confirmed.')
      }
      if (value >= Number.MAX_SAFE_INTEGER) throw new EggAwardError('Trip counter has reached its supported limit.')
      const trip: PendingTrip = { version: 1, userId: session.userId, namespace: config.namespace, tripId: crypto.randomUUID(), target: value + 1, phase: 'pending' }
      // Failure to persist stops the write. A crash after this save is uncertain
      // even if no request was sent; recovery deliberately remains read-only.
      save(trip)
      try {
        const body = object(await request(`/social/v2/public/namespaces/${ns}/users/${user}/stats/${stat}/statitems/value`, 'PUT', {
          updateStrategy: 'MAX', value: trip.target, additionalData: { tripId: trip.tripId },
        }))
        if (!body || !counter(body.currentValue) || body.currentValue < trip.target) throw new EggAwardError('Trip update was not confirmed.')
      } catch (error) {
        if (authFailure(error)) throw error
        // Lost responses, 5xx, malformed success, and rejected updates all retain
        // the operation. No blind retries, and no fabricated ownership.
      }
      return reconcile(trip)
    }),
    recover: () => lock(key, async (): Promise<EggAwardResult | null> => {
      const pending = load()
      return pending ? reconcile(pending) : null
    }),
    // The hatch flow calls this only after its hatch result is reconciled. Reading zero
    // eggs here is a guard, not evidence identifying a particular hatch result.
    finishAfterConfirmedHatch: () => lock(key, async () => {
      const pending = load()
      if (pending?.phase === 'pending') throw new EggAwardError('The pending egg award must be resolved first.')
      if (countEggs(await collection()) !== 0) throw new EggAwardError('Use existing eggs before starting another trip.')
      storage.removeItem(key)
    }),
  }
}
