import catalog from '../config/catalog.json'
import starterDog from '../config/starter-dog.json'
import type { AgsConfig } from '../config/ags.ts'
import { PETS, type PetSpecies } from '../game/pets.ts'
import { AgsRequestError, listEntitlementsWithRecovery, type Entitlement, type PlayerSession } from './ags.ts'

export type CollectionSnapshot = {
  userId: string
  namespace: string
  loadedAt: string
  pets: Record<PetSpecies, number>
  commonEggCount?: number
  rareEggCount?: number
  eggCount: number
  discoveredCount: number
  // The starter Dog entitlement. Not one of the six hatchable species.
  starterDog: boolean
}

export function mapCollection(entitlements: Entitlement[], userId: string): CollectionSnapshot {
  const pets = Object.fromEntries(PETS.map(pet => [pet.species, 0])) as Record<PetSpecies, number>
  let eggCount = 0, commonEggCount = 0, rareEggCount = 0
  let dog = false
  const seen = new Map<string, string>()
  for (const entry of entitlements) {
    if (entry.itemId === starterDog.itemId) {
      if (entry.namespace !== catalog.namespace || entry.userId !== userId) throw new AgsRequestError('collection', 'Invalid ownership record.')
      if (entry.status === 'ACTIVE') dog = true
      continue
    }
    const item = catalog.items.find(item => item.itemId === entry.itemId)
    if (!item) continue
    if (entry.namespace !== catalog.namespace || entry.userId !== userId || typeof entry.id !== 'string' || !entry.id) throw new AgsRequestError('collection', 'Invalid ownership record.')
    const signature = JSON.stringify([entry.itemId, entry.status, entry.useCount, entry.type])
    if (seen.has(entry.id)) {
      if (seen.get(entry.id) !== signature) throw new AgsRequestError('collection', 'Collection changed while loading. Please retry.')
      continue
    }
    seen.set(entry.id, signature)
    if (typeof entry.status !== 'string') throw new AgsRequestError('collection', 'Invalid ownership status.')
    if (entry.status !== 'ACTIVE') continue
    if (entry.type !== 'CONSUMABLE' || typeof entry.useCount !== 'number' || !Number.isSafeInteger(entry.useCount) || entry.useCount < 0) throw new AgsRequestError('collection', 'Invalid ownership count.')
    if (item.species === 'egg' || item.species === 'rare-egg') { eggCount += entry.useCount; if (item.species === 'egg') commonEggCount += entry.useCount; else rareEggCount += entry.useCount }
    else {
      const pet = PETS.find(pet => pet.species.toLowerCase() === item.species)
      if (!pet) throw new AgsRequestError('collection', 'Unknown catalog species.')
      pets[pet.species] += entry.useCount
    }
  }
  if (![eggCount, ...Object.values(pets)].every(Number.isSafeInteger)) throw new AgsRequestError('collection', 'Ownership count exceeds supported range.')
  return { userId, namespace: catalog.namespace, loadedAt: new Date().toISOString(), pets, eggCount, commonEggCount, rareEggCount, discoveredCount: Object.values(pets).filter(count => count > 0).length, starterDog: dog }
}

export async function loadCollection(config: AgsConfig, deviceId: string, session: PlayerSession) {
  if (config.namespace !== catalog.namespace) throw new AgsRequestError('collection', 'Catalog namespace mismatch.')
  const result = await listEntitlementsWithRecovery(config, deviceId, session)
  return { session: result.session, collection: mapCollection(result.entitlements, result.session.userId) }
}
