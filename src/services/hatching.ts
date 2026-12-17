import type { AgsConfig } from '../config/ags.ts'
import catalog from '../config/catalog.json'
import { PETS, type PetSpecies } from '../game/pets.ts'
import { listEntitlements, type PlayerSession } from './ags.ts'
import { mapCollection, type CollectionSnapshot } from './collection.ts'

type RecordData = { version: 1; userId: string; namespace: string; requestId: string; entitlementId: string; before: Record<PetSpecies, number>; beforeEggs?: number; result?: PetSpecies }
export type HatchState = { status: 'pending'; reason: 'result-unknown' | 'collection-unconfirmed'; requestId: string } | { status: 'confirmed'; species: PetSpecies; isNew: boolean; collection: CollectionSnapshot }
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>
type Lock = <T>(name: string, work: () => Promise<T>) => Promise<T>
export class HatchError extends Error {
  constructor(message: string, public readonly status?: number) { super(message); this.name = 'HatchError' }
}
export function createHatchService(config: AgsConfig, session: PlayerSession, options: { storage?: Storage; lock?: Lock } = {}) {
  if (config.namespace !== catalog.namespace || !session.userId || !session.accessToken) throw new HatchError('Invalid hatch session.')
  const storage = options.storage ?? localStorage
  const lock: Lock = options.lock ?? ((key, work) => {
    if (!navigator.locks) throw new HatchError('This browser cannot coordinate hatching safely.')
    return navigator.locks.request(key, work)
  })
  const key = `hap:hatch:v1:${encodeURIComponent(config.baseUrl)}:${config.clientId}:${config.namespace}:${session.userId}`
  function load(): RecordData | null {
    const raw = storage.getItem(key)
    if (raw === null) return null
    let row: RecordData
    try { row = JSON.parse(raw) } catch { throw new HatchError('Saved hatch needs recovery.') }
    if (!row || row.version !== 1 || row.userId !== session.userId || row.namespace !== config.namespace ||
      typeof row.requestId !== 'string' || !row.requestId || typeof row.entitlementId !== 'string' || !row.entitlementId ||
      !row.before || PETS.some(pet => !Number.isSafeInteger(row.before[pet.species]) || row.before[pet.species] < 0) ||
      (row.beforeEggs !== undefined && (!Number.isSafeInteger(row.beforeEggs) || row.beforeEggs < 1)) ||
      (row.result !== undefined && !PETS.some(pet => pet.species === row.result))) throw new HatchError('Saved hatch needs recovery.')
    return row
  }
  function pending(record: RecordData): HatchState {
    return { status: 'pending', reason: record.result ? 'collection-unconfirmed' : 'result-unknown', requestId: record.requestId }
  }
  async function ownership() {
    const entitlements = await listEntitlements(config, session, AbortSignal.timeout(10_000))
    return { entitlements, collection: mapCollection(entitlements, session.userId) }
  }
  // Pets are only granted by hatching, hatches are serialized per player, and a
  // guest identity lives in one browser, so a lost result is attributable when
  // exactly one species rose by exactly one and the egg count fell. Anything
  // else stays unresolved rather than guessed.
  function inferResult(record: RecordData, collection: CollectionSnapshot): PetSpecies | undefined {
    const changed = PETS.filter(pet => collection.pets[pet.species] !== record.before[pet.species])
    if (changed.length !== 1 || collection.pets[changed[0]!.species] !== record.before[changed[0]!.species] + 1) return undefined
    if (record.beforeEggs !== undefined && collection.eggCount >= record.beforeEggs) return undefined
    return changed[0]!.species
  }
  async function reconcile(record: RecordData): Promise<HatchState> {
    // Never replays consumption, including after 24h.
    const { collection } = await ownership()
    if (!record.result) {
      const inferred = inferResult(record, collection)
      if (!inferred) return pending(record)
      record.result = inferred
      storage.setItem(key, JSON.stringify(record))
    }
    if (collection.pets[record.result] < 1) return pending(record)
    return { status: 'confirmed', species: record.result, isNew: record.before[record.result] === 0, collection }
  }
  return {
    // Local read only: preserves the recovery surface even while offline.
    savedPending: () => { const record = load(); return record ? pending(record) : null },
    recover: () => lock(key, async () => { const record = load(); return record ? reconcile(record) : null }),
    hatch: () => lock(key, async (): Promise<HatchState> => {
      const previous = load()
      if (previous) return reconcile(previous)
      const { entitlements, collection } = await ownership()
      const eggId = catalog.items.find(item => item.species === ((collection.commonEggCount ?? collection.eggCount) > 0 ? 'egg' : 'rare-egg'))!.itemId
      const egg = entitlements.find(entry => entry.itemId === eggId && entry.status === 'ACTIVE' && entry.type === 'CONSUMABLE' && typeof entry.useCount === 'number' && entry.useCount > 0)
      if (!egg || collection.eggCount < 1 || typeof egg.id !== 'string') throw new HatchError('No usable egg is available.')
      const record: RecordData = { version: 1, userId: session.userId, namespace: config.namespace, requestId: crypto.randomUUID(), entitlementId: egg.id, before: collection.pets, beforeEggs: collection.eggCount }
      storage.setItem(key, JSON.stringify(record))
      const path = `/platform/public/namespaces/${encodeURIComponent(config.namespace)}/users/${encodeURIComponent(session.userId)}/entitlements/${encodeURIComponent(egg.id)}/decrement`
      try {
        const response = await fetch(`${config.apiUrl}${path}`, {
          method: 'PUT', headers: { Authorization: `Bearer ${session.accessToken}`, Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ requestId: record.requestId, useCount: 1 }), signal: AbortSignal.timeout(10_000),
        })
        if (!response.ok) throw new HatchError('Hatch request was not confirmed.', response.status)
        const body = await response.json()
        const reward = Array.isArray(body?.rewards) && body.rewards.length === 1 ? body.rewards[0] : undefined
        const item = catalog.items.find(item => item.itemId === reward?.itemId && item.species !== 'egg' && item.species !== 'rare-egg')
        const pet = PETS.find(pet => pet.species.toLowerCase() === item?.species)
        if (body.requestId !== record.requestId || body.replayed !== false || reward?.count !== 1 || !pet) throw new HatchError('The hatch result could not be confirmed.')
        record.result = pet.species
        storage.setItem(key, JSON.stringify(record))
      } catch (error) {
        if (error instanceof HatchError && (error.status === 401 || error.status === 403)) throw error
        // A failed save after a successful consume may lose the species, but the
        // pending record still prevents another consume on reload.
        try { return await reconcile(load() ?? record) } catch { return pending(load() ?? record) }
      }
      return reconcile(record)
    }),
    finish: (cleanup: (collection: CollectionSnapshot) => Promise<void>) => lock(key, async () => {
      const record = load()
      if (!record?.result) throw new HatchError('Resolve the hatch before continuing.')
      const result = await reconcile(record)
      if (result.status !== 'confirmed') throw new HatchError('The confirmed pet is not available in your collection yet.')
      await cleanup(result.collection)
      storage.removeItem(key)
      return result.collection
    }),
    // Lets the player continue past a result that cannot be attributed. It never
    // consumes or grants: whatever AGS applied is already in the collection, and
    // an unconsumed egg stays available for a new hatch.
    release: (cleanup: (collection: CollectionSnapshot) => Promise<void>) => lock(key, async (): Promise<HatchState | { status: 'released'; collection: CollectionSnapshot }> => {
      const record = load()
      if (!record) throw new HatchError('There is no saved hatch to release.')
      if (record.result) throw new HatchError('This hatch has a confirmed result.')
      const result = await reconcile(record)
      if (result.status === 'confirmed') return result
      const { collection } = await ownership()
      await cleanup(collection)
      storage.removeItem(key)
      return { status: 'released', collection }
    }),
  }
}
