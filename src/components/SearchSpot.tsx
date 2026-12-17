import { TEXT } from '../content/text.ts'
import { assetUrl } from '../game/asset-url.ts'

export type SearchSpotKind = 'bush' | 'log' | 'flowers'
const SEARCH_SPOT_LABELS: Record<SearchSpotKind, string> = TEXT.spots.labels

// `fresh` marks the spot the player just searched so only it plays feedback motion.
export function SearchSpot({ kind, searched = false, fresh = false, disabled = false, onSearch }: {
  kind: SearchSpotKind; searched?: boolean; fresh?: boolean; disabled?: boolean; onSearch?: () => void
}) {
  const label = SEARCH_SPOT_LABELS[kind]
  const preview = !onSearch
  const unavailable = preview || searched || disabled
  // aria-disabled rather than disabled keeps keyboard focus on the spot after a search.
  return <button className={`search-spot${searched ? ' is-searched' : ''}${searched && fresh ? ' is-fresh' : ''}`}
    aria-label={`${label}, ${searched ? TEXT.spots.actionSearched : preview ? TEXT.spots.actionPreview : TEXT.spots.actionSearch}`}
    aria-disabled={unavailable} data-spot={kind} onClick={unavailable ? undefined : onSearch}>
    <img className="search-spot-image" src={assetUrl(`/assets/meadow/${kind}.png`)} alt="" width={1254} height={1254} />
    {searched && <span className="searched-label"><span aria-hidden="true">✓ </span>{TEXT.spots.searched}</span>}
  </button>
}
