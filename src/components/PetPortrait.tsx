import type { PetSpecies } from '../game/pets.ts'
import { assetUrl } from '../game/asset-url.ts'

export function PetPortrait({ species, owned }: { species: PetSpecies; owned: boolean }) {
  const src = assetUrl(`/assets/pets/${species.toLowerCase()}.png`)
  return <div className="pet-art" aria-hidden="true">
    {owned
      ? <img src={src} alt="" width={1254} height={1254} className="pet-image" decoding="async" />
      : <><div className="pet-mask" style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }} /><b className="pet-question">?</b></>}
  </div>
}
