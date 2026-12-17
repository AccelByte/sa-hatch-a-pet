import type { SearchSpotKind } from '../components/SearchSpot.tsx'
import type { EggAwardResult } from '../services/egg-awards.ts'
import type { CollectionSnapshot } from '../services/collection.ts'
import { TEXT } from '../content/text.ts'

export const SEARCH_SPOTS: SearchSpotKind[] = ['bush', 'log', 'flowers']
// The wording lives in src/content/text.ts.
export const MEADOW_FINDS: Record<SearchSpotKind, string> = TEXT.spots.finds
// `found` is true once the spot hiding this trip's egg has been searched.
export type MeadowTripState = { searched: SearchSpotKind[]; award: EggAwardResult | null; found?: boolean }
type AwardService = { completeTrip: () => Promise<EggAwardResult>; recover: () => Promise<EggAwardResult | null> }
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>
type Lock = <T>(name: string, work: () => Promise<T>) => Promise<T>
type SavedTrip = { version: 2; searched: SearchSpotKind[]; eggSpot: SearchSpotKind }

function randomIndex(length: number) {
  return crypto.getRandomValues(new Uint32Array(1))[0]! % length
}

// Local search progress is a prototype convenience, never proof of a trusted trip.
// The egg's hiding spot is chosen once per trip and saved, so reloading or
// retrying can't move it. It only changes how many searches a trip takes;
// every trip still earns exactly one AGS-confirmed egg.
// `canStart` gates a new trip on a passed goblin round. A trip that
// already has a search keeps going, so a pass covers the whole trip.
export class SearchLockedError extends Error {
  constructor() { super('Bonk 15 goblins to earn a search first.'); this.name = 'SearchLockedError' }
}

export function createMeadowTrip({ key, storage, lock, awards, readCollection, onProgress, pickIndex = randomIndex, canStart = () => true }: {
  key: string; storage: Storage; lock: Lock; awards: AwardService
  readCollection: () => Promise<CollectionSnapshot>; onProgress?: (searched: SearchSpotKind[]) => void
  pickIndex?: (length: number) => number; canStart?: () => boolean
}) {
  const unreadable = () => new Error('Your saved search progress could not be read.')
  const validSpots = (value: unknown): value is SearchSpotKind[] =>
    Array.isArray(value) && value.every(spot => SEARCH_SPOTS.includes(spot)) && new Set(value).size === value.length
  function load(): SavedTrip | null {
    const raw = storage.getItem(key)
    if (raw === null) return null
    let value: unknown
    try { value = JSON.parse(raw) } catch { throw unreadable() }
    // Version 1 saved only the searched spots and awarded on the third one.
    if (Array.isArray(value)) {
      if (!validSpots(value)) throw unreadable()
      if (value.length === 0) return null
      return value.length === 3 ? { version: 2, searched: value, eggSpot: value[2]! } : { version: 2, searched: value, eggSpot: pick(value) }
    }
    const row = value as Partial<SavedTrip> | null
    // Searching stops once the egg is found, so a found egg is always the last search.
    if (!row || row.version !== 2 || !validSpots(row.searched) || !SEARCH_SPOTS.includes(row.eggSpot as SearchSpotKind) ||
      (row.searched.includes(row.eggSpot as SearchSpotKind) && row.searched.at(-1) !== row.eggSpot)) throw unreadable()
    return row as SavedTrip
  }
  function pick(searched: SearchSpotKind[]): SearchSpotKind {
    const open = SEARCH_SPOTS.filter(spot => !searched.includes(spot))
    return open[pickIndex(open.length)]!
  }
  function read(): SearchSpotKind[] { return load()?.searched ?? [] }
  function found(trip: SavedTrip | null) { return Boolean(trip && trip.searched.includes(trip.eggSpot)) }
  async function restoreUnlocked(): Promise<MeadowTripState> {
    const trip = load()
    const searched = trip?.searched ?? []
    const award = await awards.recover()
    if (award) return { searched, award, found: found(trip) }
    const collection = await readCollection()
    return { searched, award: collection.eggCount > 0 ? { status: 'egg-ready', collection } : null, found: found(trip) }
  }
  return {
    key,
    read,
    readState: () => { const trip = load(); return { searched: trip?.searched ?? [], found: found(trip) } },
    restore: () => lock(key, restoreUnlocked),
    search: (spot: SearchSpotKind) => lock(key, async (): Promise<MeadowTripState> => {
      if (!SEARCH_SPOTS.includes(spot)) throw new Error('Unknown search spot.')
      const trip = load() ?? { version: 2, searched: [], eggSpot: pick([]) }
      // Duplicate clicks, and any search after the egg is found, never submit another award request.
      if (trip.searched.includes(spot) || found(trip)) return restoreUnlocked()
      if (trip.searched.length === 0 && !canStart()) throw new SearchLockedError()
      const next: SavedTrip = { ...trip, searched: [...trip.searched, spot] }
      storage.setItem(key, JSON.stringify(next))
      onProgress?.(next.searched)
      return found(next) ? { searched: next.searched, award: await awards.completeTrip(), found: true } : { searched: next.searched, award: null, found: false }
    }),
    checkAgain: () => lock(key, async (): Promise<MeadowTripState> => {
      const trip = load()
      // completeTrip reconciles its persisted operation without resending it.
      // If a prior attempt failed before saving/sending, this starts that attempt.
      return found(trip) ? { searched: trip!.searched, award: await awards.completeTrip(), found: true } : restoreUnlocked()
    }),
  }
}
