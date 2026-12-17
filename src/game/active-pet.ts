import { PETS, type PetSpecies } from './pets.ts'
import { PAW_SCALE, type PawTier } from './target-round.ts'
import { assetUrl } from './asset-url.ts'
import type { CollectionSnapshot } from '../services/collection.ts'

// Active pet. The Dog is every player's starter and is always usable,
// even while its AGS entitlement is still being granted; hatched
// species become usable once AGS reports at least one owned.
export type ActivePetName = 'Dog' | PetSpecies
export type ActivePet = { name: ActivePetName; tier: PawTier; portrait?: string; pawScale: number }
export const STARTER: ActivePetName = 'Dog'

export function activePet(name: ActivePetName): ActivePet {
  const pet = PETS.find(p => p.species === name)
  return pet
    ? { name: pet.species, tier: pet.rarity, portrait: assetUrl(`/assets/pets/${pet.species.toLowerCase()}.png`), pawScale: PAW_SCALE[pet.rarity] }
    : { name: 'Dog', tier: 'Starter', portrait: assetUrl('/assets/pets/dog.png'), pawScale: PAW_SCALE.Starter }
}

// The Dog first, then owned species from Common to Mythic.
export function ownedActivePets(collection: CollectionSnapshot | undefined): ActivePet[] {
  return [activePet(STARTER), ...PETS.filter(p => (collection?.pets[p.species] ?? 0) > 0).map(p => activePet(p.species))]
}

// A saved choice that is missing, unknown, or no longer owned falls back to the Dog.
export function resolveActivePet(saved: string | undefined, collection: CollectionSnapshot | undefined): ActivePet {
  return ownedActivePets(collection).find(p => p.name === saved) ?? activePet(STARTER)
}
