import type { PawTier } from '../game/target-round.ts'
import { pawSrc } from './round-art.ts'
import { TEXT } from '../content/text.ts'

export type RoundPet = { name: string; tier: PawTier; portrait?: string }

export function PawStamp({ tier, radius }: { tier: PawTier; radius: number }) {
  return <span className="paw" style={{ width: radius * 2, height: radius * 2 }} aria-hidden="true"><img src={pawSrc(tier)} alt="" width={192} height={192} draggable={false} /></span>
}

// The active pet's portrait (the Dog's is the hand-drawn draft; a pet without one shows its paw).
export function PetThumbnail({ pet, label = true }: { pet: RoundPet; label?: boolean }) {
  return <span className="pet-thumb">
    {pet.portrait ? <img src={pet.portrait} alt="" width={48} height={48} /> : <span className="pet-thumb-placeholder" aria-hidden="true"><PawStamp tier={pet.tier} radius={12} /></span>}
    {label && <span><small>{TEXT.pet.activePet}</small><strong>{pet.name}</strong></span>}
  </span>
}
