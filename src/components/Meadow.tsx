import { normalBeaten, savedEggKind, recordLevelWin } from '../storage/levelProgress.ts'
import { eggName, type EggKind, type Level } from '../game/levels.ts'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { getAgsConfig } from '../config/ags.ts'
import { createMeadowTrip, MEADOW_FINDS, SEARCH_SPOTS, type MeadowTripState } from '../game/meadow-trip.ts'
import { createEggAwardService } from '../services/egg-awards.ts'
import { listEntitlements, type PlayerSession } from '../services/ags.ts'
import { mapCollection, type CollectionSnapshot } from '../services/collection.ts'
import { SearchSpot, type SearchSpotKind } from './SearchSpot.tsx'
import { assetUrl, cssUrl } from '../game/asset-url.ts'
import { createHatchService, type HatchState } from '../services/hatching.ts'
import { PETS } from '../game/pets.ts'
import { PetPortrait } from './PetPortrait.tsx'
import { failureReason, isOffline, useOffline } from '../services/connectivity.ts'
import { failureHint } from './failureCopy.ts'
import { EggArtwork } from './EggArtwork.tsx'
import { EggConfetti } from './EggConfetti.tsx'
import { useFocusHeading } from './useFocusHeading.ts'
import { TEXT } from '../content/text.ts'
import { PetThumbnail, type RoundPet } from './PetBits.tsx'
import { TargetRound } from './TargetRound.tsx'
import { activePet, STARTER, type ActivePet, type ActivePetName } from '../game/active-pet.ts'
import { hasSearchPass, searchPassKey, spendSearchPass } from '../storage/searchPass.ts'

type Props = {
  session: PlayerSession; onCollection: (snapshot: CollectionSnapshot) => void; reconnect: () => void; pet?: RoundPet; changePet?: () => void
  // "Choose your pet" options for the goblin round; the caller saves the choice.
  pets?: ActivePet[]; choosePet?: (name: ActivePetName) => void
}

export function MeadowContent({ session, onCollection, reconnect, pet, changePet, pets, choosePet }: Props) {
  const offline = useOffline()
  const [trip, setTrip] = useState<MeadowTripState>({ searched: [], award: null })
  // A passed goblin round earns the search chance for one trip.
  const passKey = searchPassKey(getAgsConfig(), session.userId)
  const progressKey = `${passKey}:normal-beaten`
  const trackKey = `${passKey}:egg-kind`
  const [hardUnlocked, setHardUnlocked] = useState(() => normalBeaten(passKey))
  const eggKind = useRef<EggKind>(savedEggKind(passKey))
  const [pass, setPass] = useState(() => hasSearchPass(passKey))
  const [inRound, setInRound] = useState(false)
  const [roundVisit, setRoundVisit] = useState(0)
  // The first garden check decides whether this visit starts with the goblin round.
  const [restored, setRestored] = useState(false)
  function spendPass() { spendSearchPass(passKey); setPass(false) }
  // The egg this trip found is confirmed by AGS, so its search chance is spent.
  function settle(result: MeadowTripState) { if (result.found && result.award?.status === 'egg-ready') spendPass() }
  const [working, setWorking] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [hatchState, setHatchState] = useState<HatchState | null>(null)
  const [opening, setOpening] = useState(false)
  const [freshSpot, setFreshSpot] = useState<SearchSpotKind>()
  const busy = useRef(false)
  const alive = useRef(true)
  const controller = useRef<ReturnType<typeof createMeadowTrip> | null>(null)

  function getController() {
    if (!controller.current) {
      const config = getAgsConfig()
      const key = `hap:meadow:v1:${encodeURIComponent(config.baseUrl)}:${config.clientId}:${config.namespace}:${session.userId}${eggKind.current === 'rare' ? ':rare' : ''}`
      controller.current = createMeadowTrip({
        key, storage: localStorage,
        onProgress: searched => { if (alive.current) setTrip({ searched, award: null }) },
        lock: (name, work) => {
          if (!navigator.locks) throw new Error('This browser cannot save a trip safely across tabs. Try an updated browser.')
          return navigator.locks.request(name, work)
        },
        awards: createEggAwardService(config, session, { eggKind: eggKind.current }),
        canStart: () => hasSearchPass(passKey),
        readCollection: async () => mapCollection(await listEntitlements(config, session, AbortSignal.timeout(10_000)), session.userId),
      })
    }
    return controller.current
  }

  function savedHatch() {
    try { return createHatchService(getAgsConfig(), session).savedPending() } catch { return null }
  }

  async function run(action: 'restore' | 'checkAgain' | 'hatch' | 'next' | 'release' | SearchSpotKind) {
    if (busy.current) return
    busy.current = true
    if (SEARCH_SPOTS.includes(action as SearchSpotKind)) setFreshSpot(action as SearchSpotKind)
    setWorking(true); setOpening(action === 'hatch'); setError(null); setNeedsLogin(false)
    try {
      const engine = getController()
      const config = getAgsConfig()
      const hatcher = createHatchService(config, session)
      if (isOffline()) {
        setHatchState(hatcher.savedPending())
        setTrip(old => ({ ...old, ...engine.readState() }))
        return
      }
      const cleanup = async (collection: CollectionSnapshot) => {
        if (collection.eggCount === 0) {
          await createEggAwardService(config, session).finishAfterConfirmedHatch()
          await createEggAwardService(config, session, { eggKind: 'rare' }).finishAfterConfirmedHatch()
        }
        // Normally already spent when the egg was confirmed; never carried into the next trip.
        spendPass()
        localStorage.setItem(engine.key, '[]')
      }
      if (action === 'next' || action === 'release') {
        const outcome = await navigator.locks.request(engine.key, async () => {
          if (action === 'next') return { status: 'released' as const, collection: await hatcher.finish(cleanup) }
          return hatcher.release(cleanup)
        })
        if (!alive.current) return
        if (outcome.status !== 'released') {
          // Releasing re-checks first and may still identify the pet.
          setHatchState(outcome)
          if (outcome.status === 'confirmed') onCollection(outcome.collection)
          return
        }
        setHatchState(null)
        onCollection(outcome.collection)
        const restored = await engine.restore()
        settle(restored)
        setTrip(restored)
        return
      }
      const saved = hatcher.savedPending()
      if (saved) setHatchState(saved)
      const hatch = action === 'hatch' ? await hatcher.hatch() : await hatcher.recover()
      if (!alive.current) return
      setHatchState(hatch)
      if (hatch) {
        if (hatch.status === 'confirmed') onCollection(hatch.collection)
        return
      }
      const result = action === 'restore' ? await engine.restore() : action === 'checkAgain' ? await engine.checkAgain() : action === 'hatch' ? await engine.restore() : await engine.search(action)
      if (!alive.current) return
      settle(result)
      setTrip(result)
      if (result.award?.status === 'egg-ready') onCollection(result.award.collection)
    } catch (cause) {
      if (!alive.current) return
      // Keep all locally completed searches, including the third spot when the
      // network fails before the award request can return.
      try { const saved = getController().readState(); setTrip(old => ({ ...old, ...saved, award: null })) } catch { /* preserve last rendered progress */ }
      // Corrupt storage returns null and stays blocked by the error state below.
      const saved = savedHatch()
      if (saved) setHatchState(saved)
      const reason = failureReason(cause)
      setNeedsLogin(reason === 'session')
      setError(`${failureHint(reason)} ${saved ? TEXT.meadow.safe.hatch : action === 'hatch' ? TEXT.meadow.safe.egg : TEXT.meadow.safe.searches}`)
    } finally {
      busy.current = false
      if (alive.current) { setWorking(false); setOpening(false); setRestored(true) }
    }
  }

  useEffect(() => {
    alive.current = true
    void run('restore')
    const sync = (event: StorageEvent) => {
      if (event.key === null || event.key === progressKey) setHardUnlocked(normalBeaten(passKey))
      if (event.key === null || event.key === trackKey) { eggKind.current = savedEggKind(passKey); controller.current = null }
      if (event.key === null || event.key === passKey) setPass(hasSearchPass(passKey))
      if (event.key === null || event.key === controller.current?.key || event.key?.startsWith('hap:egg-award:') || event.key?.startsWith('hap:hatch:')) void run('restore')
    }
    window.addEventListener('storage', sync)
    return () => { alive.current = false; window.removeEventListener('storage', sync) }
    // Parent remounts this component whenever its authenticated session changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function earnedSearch(level: Level) {
    try {
      eggKind.current = recordLevelWin(passKey, level)
      setHardUnlocked(normalBeaten(passKey))
      controller.current = null
      // Keep the victory screen mounted even though the meadow is now unlocked.
      setInRound(true)
      setPass(true)
    } catch {
      setError(TEXT.meadow.passSaveFailed)
      setInRound(false)
    }
  }
  // The search was saved on victory. Never grant again from a stale result page
  // after another tab has already used that search.
  function passed() { setInRound(false); setRoundVisit(value => value + 1) }

  // Without a search chance, the guarded meadow *is* the round's start page:
  // Play → start round → pass → search. An owned or pending egg, a pending
  // hatch, a trip under way, or an error skips it and shows the meadow.
  const guarded = restored && !pass && !hatchState && !opening && !error && trip.award === null && !trip.found && trip.searched.length === 0
  if ((guarded || inRound) && !hatchState) {
    const roundPet = pet ?? activePet(STARTER)
    return <TargetRound key={roundVisit} hardUnlocked={hardUnlocked} pet={roundPet} onPass={passed} onEarnSearch={earnedSearch} {...(guarded ? {} : { onExit: () => setInRound(false) })} {...(pets && choosePet ? { pets, onChoosePet: choosePet } : {})} />
  }
  if (!restored && !pass) return <main className="content"><section className="paper round-panel" aria-busy="true"><p className="eyebrow">{TEXT.meadow.eyebrow}</p><h1>{TEXT.meadow.checkingGarden}</h1></section></main>
  if (hatchState || opening) return <HatchView offline={offline} state={hatchState} working={working} error={error} needsLogin={needsLogin}
    retry={() => void run('restore')} next={() => void run('next')} release={() => void run('release')} reconnect={reconnect} />
  const visibleEggKind: EggKind = trip.award?.status === 'egg-ready' ? ((trip.award.collection.commonEggCount ?? trip.award.collection.eggCount) > 0 ? 'common' : 'rare') : eggKind.current
  return <MeadowView eggKind={visibleEggKind} offline={offline} hatch={() => void run('hatch')} trip={trip} freshSpot={freshSpot} hasPass={pass} startRound={() => { setError(null); setInRound(true) }} {...(pet && changePet ? { pet, changePet } : {})} working={working} error={error} needsLogin={needsLogin}
    search={spot => void run(spot)} checkAgain={() => void run('checkAgain')} reconnect={reconnect} />
}

export function MeadowView({ trip, working, error, needsLogin, search, checkAgain, reconnect, hatch, offline = false, freshSpot, pet, changePet, hasPass = true, startRound, eggKind = 'common' }: {
  trip: MeadowTripState; working: boolean; error: string | null; needsLogin: boolean
  search: (spot: SearchSpotKind) => void; checkAgain: () => void; reconnect: () => void; hatch?: () => void; offline?: boolean; freshSpot?: SearchSpotKind | undefined
  pet?: RoundPet; changePet?: () => void
  // Without a passed round, a new trip starts with the goblin round.
  hasPass?: boolean; startRound?: () => void; eggKind?: EggKind
}) {
  const heading = useFocusHeading()
  const ready = trip.award?.status === 'egg-ready'
  const eggPanel = useRef<HTMLElement>(null)
  const eggAnnounced = useRef(false)
  useEffect(() => {
    if (!ready) { eggAnnounced.current = false; return }
    if (working || eggAnnounced.current) return
    eggAnnounced.current = true
    // Bring the confirmed egg and hatch action into view once, including on
    // restoration. Keep keyboard focus where the player left it.
    eggPanel.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'end',
    })
  }, [ready, working])
  const pending = trip.award?.status === 'pending' || Boolean(trip.found)
  // An owned or pending egg skips the round; so does a trip already under way.
  const gated = !hasPass && !ready && !pending && trip.searched.length === 0
  const blocked = offline || working || ready || pending || gated || Boolean(error)
  const T = TEXT.meadow
  const message = offline ? T.status.offline : working ? trip.found ? T.status.foundChecking : T.status.checking
    : ready ? `Your ${eggName(eggKind)} is saved in your online collection.`
    : gated && !error ? T.status.guarded
    : error ?? (pending ? T.status.pending
      : trip.searched.length ? T.status.noEgg(MEADOW_FINDS[trip.searched[trip.searched.length - 1]!], 3 - trip.searched.length) : T.status.start)
  return <main className="content">
    {ready && trip.found && freshSpot && <EggConfetti />}
    <section className="page-heading"><div><p className="eyebrow">{T.eyebrow}</p>
      <h1 ref={heading} tabIndex={-1}>{ready ? `${eggName(eggKind)} found!` : gated ? T.titleGuarded : T.title}</h1>
      <p>{ready ? T.introReady : gated ? T.introGuarded : `${eggName(eggKind)}: ${eggKind === 'rare' ? 'Whale, Lion or Dragon' : 'Cat, Giraffe or Elephant'}. Search the hiding spots.`}</p>
      <div className="meadow-heading-actions">
        {pet && changePet && <button className="active-pet-button" onClick={changePet} aria-label={T.activePetButton(pet.name)}><PetThumbnail pet={pet} /></button>}
        {gated && !working && !error && startRound && <button className="button primary" disabled={offline} onClick={startRound}>{T.startRound}</button>}
      </div></div>
      {!gated && <div className="progress"><small>{ready && trip.searched.length < 3 ? T.progressWaitingLabel : T.progressLabel}</small><strong>{ready && trip.searched.length < 3 ? T.progressWaiting : T.progress(trip.searched.length)}</strong><progress max={3} value={trip.searched.length} aria-label={T.progressAria} /></div>}
    </section>
    <section className="meadow" aria-label={T.areaLabel} aria-busy={working} style={{ '--meadow-bg-wide': cssUrl('/assets/jungle/background-wide.png'), '--meadow-bg-tall': cssUrl('/assets/jungle/background-tall.png') } as CSSProperties}>
      {SEARCH_SPOTS.map(kind => <SearchSpot key={kind} kind={kind} searched={trip.searched.includes(kind)} fresh={kind === freshSpot} disabled={blocked} onSearch={() => search(kind)} />)}
    </section>
    <section ref={eggPanel} className="trip-status paper" aria-labelledby="trip-status-title">
      <div><h2 id="trip-status-title">{ready ? T.statusTitles.ready : pending ? T.statusTitles.pending : gated ? T.statusTitles.guarded : T.statusTitles.default}</h2>
        <p role="status" aria-live="polite">{message}</p>
        {trip.searched.length > 0 && <><ul className="meadow-finds" aria-label={T.findsLabel}>{trip.searched.map(spot => <li key={spot} className={spot === freshSpot ? 'is-fresh' : undefined}>{trip.found && spot === trip.searched.at(-1) ? `${eggName(eggKind)}!` : MEADOW_FINDS[spot]}</li>)}</ul><small>{T.findsNote}</small></>}
        {!working && !ready && (pending || error || offline) && <div className="actions"><button className="button primary" disabled={offline} onClick={needsLogin ? reconnect : checkAgain}>{needsLogin ? T.reconnect : T.checkAgain}</button></div>}
        {ready && <div className="actions"><button className="button primary" disabled={offline || working || !hatch} onClick={hatch}>{`Hatch ${eggName(eggKind)}`}</button></div>}
      </div>
      {ready && <EggArtwork kind={eggKind} sparkles={Boolean(trip.found && freshSpot)} />}
    </section>
  </main>
}


export function HatchView({ state, working, error, needsLogin, retry, next, release, reconnect, offline = false }: {
  state: HatchState | null; working: boolean; error: string | null; needsLogin: boolean
  retry: () => void; next: () => void; release?: () => void; reconnect: () => void; offline?: boolean
}) {
  const waitingForCollection = state?.status === 'pending' && state.reason === 'collection-unconfirmed'
  const unattributed = state?.status === 'pending' && state.reason === 'result-unknown'
  const pet = state?.status === 'confirmed' ? PETS.find(pet => pet.species === state.species) : undefined
  const heading = useFocusHeading()
  const H = TEXT.hatch
  return <main className="content"><section className="paper hatch-result" aria-busy={working}>
    {/* Motion is presentation only: the reveal mounts after AGS confirms the species. */}
    {pet ? <div className="hatch-reveal" key={pet.species}><img className="hatch-sparkles" src={assetUrl('/assets/egg/sparkles.svg')} alt="" aria-hidden="true" width={320} height={320} /><PetPortrait species={pet.species} owned /></div>
      : <EggArtwork phase={working ? 'cracked' : 'intact'} />}
    <p className="eyebrow">{pet ? pet.rarity : H.eyebrow}</p>
    <h1 ref={heading} tabIndex={-1}>{pet ? H.meet(pet.species) : working ? state ? H.checkingSaved : H.opening : waitingForCollection ? H.beingSaved : H.needsCheck}</h1>
    <p role="status">{offline ? H.offline : error ?? (state?.status === 'confirmed' ? `${state.isNew ? H.isNew : H.isDuplicate} ${H.nowHave(state.collection.pets[state.species], state.species)}` : working ? H.waiting : waitingForCollection ? H.savedWaiting : H.unconfirmed)}</p>
    {state?.status === 'pending' && <p className="hatch-reference">{H.reference} <code>{state.requestId}</code></p>}
    {!working && <div className="actions"><button className="button primary" disabled={offline} onClick={needsLogin ? reconnect : pet ? next : retry}>{needsLogin ? H.reconnect : pet ? H.back : H.checkAgain}</button>
      {unattributed && !needsLogin && release && <button className="button quiet" disabled={offline} onClick={release}>{H.continue}</button>}</div>}
  </section></main>
}
