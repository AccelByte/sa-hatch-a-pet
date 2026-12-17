import type { ActivePet, ActivePetName } from '../game/active-pet.ts'
import { PetThumbnail } from './PetBits.tsx'
import { TEXT } from '../content/text.ts'

// "Choose your pet". Native radios keep it usable with mouse, touch,
// keyboard, and screen readers.
export function PetPicker({ options, active, choose, legend, hint }: {
  options: ActivePet[]; active: ActivePetName; choose: (name: ActivePetName) => void; legend: string; hint?: string
}) {
  return <fieldset className="pet-picker">
    <legend>{legend}</legend>
    {hint && <p className="pet-picker-hint">{hint}</p>}
    <div className="pet-picker-options">
      {options.map(pet => <label key={pet.name} className={`pet-option${pet.name === active ? ' is-active' : ''}`}>
        <input type="radio" name={`active-pet-${legend.toLowerCase().replace(/[^a-z]+/g, '-')}`} value={pet.name} checked={pet.name === active} onChange={() => choose(pet.name)} />
        <PetThumbnail pet={pet} label={false} />
        <span className="pet-option-copy"><strong>{pet.name}</strong><small>{pet.tier}</small>{pet.name === active && <span className="pet-option-tag">{TEXT.pet.activeTag}</span>}</span>
      </label>)}
    </div>
  </fieldset>
}
