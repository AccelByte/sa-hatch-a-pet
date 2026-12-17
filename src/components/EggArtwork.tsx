import './EggArtwork.css'
import { assetUrl } from '../game/asset-url.ts'

// Presentation only. The caller controls phases after authoritative game updates.
export function EggArtwork({ phase = 'intact', sparkles = false, kind = 'common' }: {
  phase?: 'intact' | 'cracked'; sparkles?: boolean; kind?: 'common' | 'rare'
}) {
  return <div className={`egg-artwork${kind === 'rare' ? ' egg-artwork-rare' : ''}`} aria-hidden="true">
    <img className="egg-artwork-shell" src={assetUrl(`/assets/egg/${phase === 'cracked' ? 'cracked' : 'mystery'}.png`)} alt="" width={1254} height={1254} />
    {sparkles && <img className="egg-artwork-sparkles" src={assetUrl('/assets/egg/sparkles.svg')} alt="" width={320} height={320} />}
  </div>
}
