import { useRef, useState } from 'react'
import { getAgsConfig } from './config/ags.ts'
import { PETS } from './game/pets.ts'
import { AgsRequestError, loginWithDevice, type PlayerSession } from './services/ags.ts'
import { DeviceIdentityError, getOrCreateDeviceId } from './storage/deviceIdentity.ts'
import { loadCollection as fetchCollection, type CollectionSnapshot } from './services/collection.ts'
import { PetPortrait } from './components/PetPortrait.tsx'
import { MeadowContent } from './components/Meadow.tsx'
import { createStarterDogService } from './services/starter-dog.ts'
import { TargetRound, type RoundPet } from './components/TargetRound.tsx'
import type { PawTier } from './game/target-round.ts'
import { ownedActivePets, resolveActivePet, type ActivePet, type ActivePetName } from './game/active-pet.ts'
import { assetUrl } from './game/asset-url.ts'
import { readActivePet, saveActivePet } from './storage/activePet.ts'
import { PetPicker } from './components/PetPicker.tsx'
import { failureReason, isOffline, useOffline, type FailureReason } from './services/connectivity.ts'
import { failureHint, loginTitle } from './components/failureCopy.ts'
import { useFocusHeading } from './components/useFocusHeading.ts'
import { TEXT } from './content/text.ts'
import './App.css'

type View = 'welcome' | 'signing-in' | 'loading-collection' | 'error' | 'meadow' | 'collection'
type ErrorKind = 'storage' | 'login' | 'collection'

const tutorialUrl = assetUrl('tutorial.html')

function EggMark() {
  return <span className="egg-mark" aria-hidden="true"><i /></span>
}

function Welcome({ play, offline }: { play: () => void; offline: boolean }) {
  return <main className="welcome">
    <section className="paper welcome-card" aria-labelledby="title">
      <EggMark />
      <p className="eyebrow">{TEXT.welcome.eyebrow}</p>
      <h1 id="title">{TEXT.app.name}</h1>
      <p>{TEXT.welcome.intro}</p>
      <button className="button primary large" disabled={offline} onClick={play}>{TEXT.welcome.play} <span aria-hidden="true">→</span></button>
      {offline && <p role="status">{TEXT.welcome.offline}</p>}
      <small>{TEXT.welcome.guestNote}</small>
      <a className="tutorial-link" href={tutorialUrl}>{TEXT.welcome.tutorial} <span aria-hidden="true">→</span></a>
    </section>
    <i className="hill hill-one" /><i className="hill hill-two" />
  </main>
}

function Loading({ collection }: { collection: boolean }) {
  const copy = collection ? TEXT.loading.collection : TEXT.loading.signingIn
  return <main className="status" aria-busy="true">
    <section className="paper status-card">
      <div className="loading-egg" aria-hidden="true"><i /><i /><i /></div>
      <p className="eyebrow">{TEXT.loading.eyebrow}</p>
      <h1>{copy.title}</h1>
      <p>{copy.body}</p>
      <span className="sr-only" role="status">{copy.status}</span>
    </section>
  </main>
}

const STALE_AFTER_MS = 5 * 60 * 1000

export function ErrorView({ kind, reason = 'unknown', retry, back, offline = false }: { kind: ErrorKind; reason?: FailureReason; retry: () => void; back: () => void; offline?: boolean }) {
  const storageError = kind === 'storage'
  const collectionError = kind === 'collection'
  // Web Locks and crypto.randomUUID only exist on https:// or localhost pages.
  const insecure = storageError && globalThis.isSecureContext === false
  const heading = useFocusHeading()
  return <main className="status">
    <section className="paper status-card">
      <div className="rain" aria-hidden="true">☂</div>
      <p className="eyebrow">{storageError ? TEXT.error.storageEyebrow : TEXT.error.eyebrow}</p>
      <h1 ref={heading} tabIndex={-1}>{insecure ? TEXT.error.insecureTitle : storageError ? TEXT.error.storageTitle : collectionError ? TEXT.error.collectionTitle : loginTitle(reason)}</h1>
      <p>{insecure ? TEXT.error.insecureBody : storageError ? TEXT.error.storageBody : collectionError ? TEXT.error.collectionBody(failureHint(reason)) : TEXT.error.loginBody(failureHint(reason))}</p>
      <p role="status">{offline ? TEXT.error.offline : TEXT.error.ready}</p>
      <div className="actions"><button className="button primary" disabled={offline} onClick={retry}>{TEXT.error.retry}</button><button className="button quiet" onClick={back}>{TEXT.error.back}</button></div>
    </section>
  </main>
}

function Header({ view, go, offline = false }: { view: View; go: (view: View) => void; offline?: boolean }) {
  return <header className="header">
    <button className="brand" aria-label={TEXT.header.brandLabel} onClick={() => go('meadow')}><EggMark /><span>{TEXT.app.name}</span></button>
    <span className={`connected${offline ? ' is-offline' : ''}`}><i /> {offline ? <>{TEXT.header.offline}<span className="badge-detail">{TEXT.header.offlineDetail}</span></> : TEXT.header.online}</span><nav aria-label={TEXT.header.navLabel}>
      <button aria-current={view === 'meadow' ? 'page' : undefined} onClick={() => go('meadow')}>⌂ <span>{TEXT.header.meadow}</span></button>
      <button aria-current={view === 'collection' ? 'page' : undefined} onClick={() => go('collection')}>♡ <span>{TEXT.header.collection}</span></button>
      <a href={tutorialUrl}>? <span>{TEXT.header.tutorial}</span></a>
    </nav>
  </header>
}

export function Collection({ go, collection, refresh, refreshing, refreshFailed, offline = false, now: nowProp, pet, choosePet }: {
  go: (view: View) => void; collection: CollectionSnapshot | undefined
  refresh: () => void; refreshing: boolean; refreshFailed: FailureReason | false; offline?: boolean; now?: number
  pet?: ActivePet; choosePet?: (name: ActivePetName) => void
}) {
  // Staleness is judged when the screen opens; tests pass a fixed time.
  const [openedAt] = useState(() => Date.now())
  const now = nowProp ?? openedAt
  const stale = !collection || now - Date.parse(collection.loadedAt) > STALE_AFTER_MS
  const heading = useFocusHeading()
  const discovered = collection?.discoveredCount ?? 0
  const total = Object.values(collection?.pets ?? {}).reduce((sum, count) => sum + count, 0)
  const T = TEXT.collection
  return <div className="shell"><Header view="collection" go={go} offline={offline} />
    <main className="content collection-content">
      <section className="page-heading"><div><p className="eyebrow">{T.eyebrow}</p><h1 ref={heading} tabIndex={-1}>{T.title}</h1><p>{T.intro}</p></div>
        <div className="collection-summary"><strong>{discovered} <small>/ 6</small></strong><span>{T.speciesLabel}</span><progress value={discovered} max={6} aria-label={T.speciesProgressLabel} /></div>
      </section>
      <div className="collection-toolbar"><div><strong>{T.pets(total)}</strong><span>{` · ${collection?.commonEggCount ?? collection?.eggCount ?? 0} Common Eggs · ${collection?.rareEggCount ?? 0} Rare Eggs`}</span></div><button className="button quiet" disabled={refreshing || offline} onClick={refresh}>{refreshing ? T.refreshing : T.refresh}</button></div>
      <p className={`collection-status${offline || refreshFailed || stale ? ' is-stale' : ''}`} role="status">{offline ? T.offline : refreshing ? T.checking : refreshFailed ? T.refreshFailed(failureHint(refreshFailed)) : `${T.lastChecked(collection ? new Date(collection.loadedAt).toLocaleTimeString() : '—')} ${stale ? T.stale : T.fresh}`}</p>
      {pet && choosePet && <section className="paper active-pet-panel"><PetPicker options={ownedActivePets(collection)} active={pet.name} choose={choosePet} legend={T.activePetLegend} /></section>}
      {discovered === 0 && <section className="empty-collection paper"><EggMark /><div><h2>{T.emptyTitle}</h2><p>{T.emptyBody}</p></div></section>}
      {discovered === 6 && <p className="collection-complete">{T.complete}</p>}
      <ul className="pet-grid" aria-label={T.gridLabel}>{PETS.map(({ species, rarity, tone }) => {
        const count = collection?.pets[species] ?? 0
        return <li className={`pet-card ${count > 0 ? 'owned' : 'unowned'}`} key={species}>
          <div className={`portrait ${tone}`}><PetPortrait species={species} owned={count > 0} />{count > 0 && <span className="owned-badge" aria-label={T.ownedBadge(count)}>×{count}</span>}</div>
          <div className="pet-copy"><div><h2>{count > 0 ? species : <><span aria-hidden="true">{T.undiscoveredName}</span><span className="sr-only">{T.undiscoveredLabel}</span></>}</h2><small>{rarity}</small>{count > 0 && pet?.name === species && <span className="pet-option-tag">{T.activeTag}</span>}</div><span>{count > 0 ? T.owned(count) : T.notDiscovered}</span></div>
        </li>
      })}</ul>
      
      <button className="button primary back" onClick={() => go('meadow')}>{T.back}</button>
    </main>
  </div>
}

// Preview: `#round` (optionally `?tier=Mythic` or `&noTimer=1`) plays the
// goblin round without login or AGS calls, for tuning the round and its art. It
// never earns a search; the real round is started from the meadow.
function roundPreviewPet(query: URLSearchParams): RoundPet {
  const tier = query.get('tier')
  const pet = PETS.find(p => p.rarity === tier)
  return pet ? { name: pet.species, tier: pet.rarity, portrait: assetUrl(`/assets/pets/${pet.species.toLowerCase()}.png`) } : { name: 'Dog', tier: 'Starter' satisfies PawTier, portrait: assetUrl('/assets/pets/dog.png') }
}
function RoundPreview() {
  const query = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
  const [message, setMessage] = useState<string | null>(null)
  return <div className="shell">
    {message && <p className="sr-only" role="status">{message}</p>}
    <TargetRound pet={roundPreviewPet(query)} {...(query.get('noTimer') === '1' ? { noTimer: true } : {})}
      onPass={() => setMessage(TEXT.preview.passed)} onExit={() => setMessage(TEXT.preview.exit)} />
  </div>
}

export function App() {
  if (window.location.hash.startsWith('#round')) return <RoundPreview />
  return <Game />
}

function Game() {
  const offline = useOffline()
  const [view, setView] = useState<View>(window.location.hash === '#error' ? 'error' : 'welcome')
  const [session, setSession] = useState<PlayerSession>()
  const [collection, setCollection] = useState<CollectionSnapshot>()
  const [errorKind, setErrorKind] = useState<ErrorKind>('login')
  const [errorReason, setErrorReason] = useState<FailureReason>('unknown')
  const busy = useRef(false)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshFailed, setRefreshFailed] = useState<FailureReason | false>(false)
  const dogRequestedFor = useRef<string | undefined>(undefined)
  // The saved choice is read per player at sign-in, then always
  // re-checked against the current AGS collection (fallback: the Dog).
  const [savedPet, setSavedPet] = useState<string | undefined>(undefined)
  const pet = resolveActivePet(savedPet, collection)
  function choosePet(name: ActivePetName) {
    setSavedPet(name)
    if (session) saveActivePet(session.userId, name)
  }

  // Request the starter Dog once per player in the background. Never
  // awaited, so a slow or failed grant can't block play.
  function requestStarterDog(active: PlayerSession, loaded: CollectionSnapshot) {
    if (loaded.starterDog || dogRequestedFor.current === active.userId) return
    dogRequestedFor.current = active.userId
    void createStarterDogService(getAgsConfig(), active).ensure().then(result => {
      if (result.status !== 'owned') return
      setCollection(previous => previous?.userId === active.userId ? { ...previous, starterDog: true } : previous)
    })
  }

  async function refreshCollection() {
    if (!session || busy.current || isOffline()) return
    busy.current = true
    setRefreshing(true)
    setRefreshFailed(false)
    try {
      const result = await fetchCollection(getAgsConfig(), getOrCreateDeviceId(), session)
      setSession(result.session)
      setCollection(result.collection)
    } catch (error) {
      setRefreshFailed(failureReason(error))
    } finally {
      busy.current = false
      setRefreshing(false)
    }
  }

  async function loadCollection(activeSession: PlayerSession) {
    if (busy.current || isOffline()) return
    busy.current = true
    setView('loading-collection')
    try {
      const deviceId = getOrCreateDeviceId()
      const result = await fetchCollection(getAgsConfig(), deviceId, activeSession)
      setSession(result.session)
      setCollection(result.collection)
      setSavedPet(readActivePet(result.session.userId))
      requestStarterDog(result.session, result.collection)
      setView('meadow')
    } catch (error) {
      setErrorKind('collection')
      setErrorReason(failureReason(error))
      setView('error')
    } finally {
      busy.current = false
    }
  }

  async function play() {
    if (busy.current || isOffline()) return
    busy.current = true
    setView('signing-in')
    try {
      const deviceId = getOrCreateDeviceId()
      const activeSession = await loginWithDevice(getAgsConfig(), deviceId)
      setSession(activeSession)
      setView('loading-collection')
      const result = await fetchCollection(getAgsConfig(), deviceId, activeSession)
      setSession(result.session)
      setCollection(result.collection)
      setSavedPet(readActivePet(result.session.userId))
      requestStarterDog(result.session, result.collection)
      setView('meadow')
    } catch (error) {
      setErrorKind(error instanceof DeviceIdentityError ? 'storage' : error instanceof AgsRequestError ? error.kind : 'login')
      setErrorReason(failureReason(error))
      setView('error')
    } finally {
      busy.current = false
    }
  }

  if (view === 'welcome') return <Welcome offline={offline} play={() => void play()} />
  if (view === 'signing-in') return <Loading collection={false} />
  if (view === 'loading-collection') return <Loading collection />
  if (view === 'error') return <ErrorView offline={offline} kind={errorKind} reason={errorReason} retry={() => session && errorKind === 'collection' ? void loadCollection(session) : void play()} back={() => setView('welcome')} />
  if (view === 'collection') return <Collection offline={offline} go={setView} collection={collection} refresh={() => void refreshCollection()} refreshing={refreshing} refreshFailed={refreshFailed} pet={pet} choosePet={choosePet} />
  return <div className="shell"><Header offline={offline} view="meadow" go={setView} />{session && <MeadowContent key={session.accessToken} session={session} onCollection={setCollection} reconnect={() => void loadCollection(session)} pet={pet} changePet={() => setView('collection')} pets={ownedActivePets(collection)} choosePet={choosePet} />}</div>
}
