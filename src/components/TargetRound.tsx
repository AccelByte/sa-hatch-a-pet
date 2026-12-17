import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { GOBLIN_RADIUS, createTargetRound, pawRadius, type RoundSnapshot } from '../game/target-round.ts'
import { useFocusHeading } from './useFocusHeading.ts'
import { TEXT } from '../content/text.ts'
import { PawStamp, PetThumbnail, type RoundPet } from './PetBits.tsx'
import { ROUND_ART, goblinSrc, goblinVariant, type GoblinState, type GoblinVariant } from './round-art.ts'
import { assetUrl, cssUrl } from '../game/asset-url.ts'
import { PetPicker } from './PetPicker.tsx'
import type { ActivePet, ActivePetName } from '../game/active-pet.ts'
export { PawStamp, PetThumbnail, type RoundPet }
import { HARD_ROUND, type Level } from '../game/levels.ts'
import './TargetRound.css'

// Goblin target round screen. Game rules live in game/target-round.ts;
// this component only measures the play area, forwards pointer input, renders
// the engine's snapshot, and drives it each animation frame. The round only
// decides whether a search is earned; it never touches rewards.

type Phase = 'intro' | 'playing' | 'result'
type Stamp = { id: number; x: number; y: number; at: number }
type Bonk = { id: number; x: number; y: number; at: number; variant: GoblinVariant }

const DESKTOP_MIN_WIDTH = 768
const EFFECT_MS = 350
const PAW_STAMP_MS = 900 // Linger beyond the defeated goblin’s exit.
const APPEAR_MS = 250

// Goblin sprites. The body is drawn at about 54% of the image, so the
// image is scaled up to make the body cover the goblin's hit area.
const GOBLIN_ART_SCALE = 1.75

export function GoblinSprite({ size, variant = 'moss', state = 'idle' }: { size: number; variant?: GoblinVariant; state?: GoblinState }) {
  return <span className="goblin" style={{ width: size, height: size }} aria-hidden="true">
    <img src={goblinSrc(variant, state)} alt="" width={256} height={256} draggable={false} style={{ width: size * GOBLIN_ART_SCALE, height: size * GOBLIN_ART_SCALE }} />
  </span>
}

// Preload every sprite so the first appearance of each isn't a blank frame.
function usePreloadRoundArt() {
  useEffect(() => { for (const src of ROUND_ART) { const image = new Image(); image.src = src } }, [])
}

// The start page's artwork, composed from the meadow art and the
// goblin sprites: a goblin standing guard in front of each hiding spot.
const GUARD_POSTS = [
  { spot: 'bush', goblin: 'moss' }, { spot: 'log', goblin: 'plum' }, { spot: 'flowers', goblin: 'teal' },
] as const satisfies readonly { spot: string; goblin: GoblinVariant }[]
export function GoblinGuardScene() {
  return <div className="guard-scene" role="img" aria-label={TEXT.round.sceneLabel} style={{ '--guard-scene-bg': cssUrl('/assets/meadow/background.png') } as CSSProperties}>
    {GUARD_POSTS.map(({ spot, goblin }) => <span key={spot} className={`guard-post guard-${spot}`} aria-hidden="true">
      <img className="guard-spot" src={assetUrl(`/assets/meadow/${spot}.png`)} alt="" width={1254} height={1254} draggable={false} />
      <img className="guard-goblin" src={goblinSrc(goblin, 'idle')} alt="" width={256} height={256} draggable={false} />
    </span>)}
  </div>
}

export function RoundIntro({ pet, start, level = 'normal', setLevel, hardUnlocked = false, pets, choosePet }: {
  pet: RoundPet; start: () => void; level?: Level; setLevel?: (value: Level) => void; hardUnlocked?: boolean
  pets?: ActivePet[]; choosePet?: (name: ActivePetName) => void
}) {
  const heading = useFocusHeading()
  return <section className="paper round-panel round-start" aria-labelledby="round-title">
    <GoblinGuardScene />
    <p className="eyebrow">{TEXT.round.eyebrow}</p>
    <h1 id="round-title" ref={heading} tabIndex={-1}>{TEXT.round.title}</h1>
    <p>{TEXT.round.intro}</p>
    {pets && choosePet
      ? <PetPicker options={pets} active={pet.name as ActivePetName} choose={choosePet} legend={TEXT.round.choosePet} />
      : <PetThumbnail pet={pet} />}
    {setLevel && <fieldset className="mode-picker">
      <legend>Level</legend><div className="mode-options">
        {(['normal', 'hard'] as const).map(value => <label key={value} className={`mode-option${level === value ? ' is-active' : ''}`}>
          <input type="radio" name="round-level" value={value} checked={level === value} disabled={value === 'hard' && !hardUnlocked} onChange={() => setLevel(value)} />
          <span><strong>{value === 'normal' ? 'Normal' : 'Hard'}</strong>{value === 'hard' && !hardUnlocked && <small>Beat Normal to unlock</small>}</span>
        </label>)}
      </div>
      <p className="level-hint">{level === 'hard' ? 'Beat Hard to find a Rare Egg.' : 'Beat Normal to find a Common Egg.'}</p>
    </fieldset>}
    <div className="actions"><button className="button primary large" onClick={start}>{TEXT.round.start}</button></div>
  </section>
}

export function RoundHud({ pet, snapshot }: { pet: RoundPet; snapshot: RoundSnapshot }) {
  const seconds = snapshot.remainingMs === null ? null : Math.ceil(snapshot.remainingMs / 1000)
  return <div className="round-hud">
    <PetThumbnail pet={pet} />
    <span className="round-stat"><small>{TEXT.round.timeLabel}</small><strong>{seconds === null ? TEXT.round.timeEasy : TEXT.round.seconds(seconds)}</strong></span>
    <span className="round-stat"><small>{TEXT.round.goblinsLabel}</small><strong>{TEXT.round.goblins(snapshot.hits, snapshot.target)}</strong>
      <progress max={snapshot.target} value={snapshot.hits} aria-label={TEXT.round.goblinsAria} /></span>
  </div>
}

export function RoundResult({ snapshot, retry, pass, exit }: { snapshot: RoundSnapshot; retry: () => void; pass: () => void; exit?: (() => void) | undefined }) {
  const heading = useFocusHeading()
  const passed = snapshot.status === 'passed'
  const voided = snapshot.status === 'voided'
  return <section className="paper round-panel" aria-labelledby="round-result-title">
    <p className="eyebrow">{passed ? TEXT.round.resultEyebrowPassed : TEXT.round.resultEyebrow}</p>
    <h1 id="round-result-title" ref={heading} tabIndex={-1}>{passed ? TEXT.round.passedTitle : voided ? TEXT.round.pausedTitle : TEXT.round.failedTitle}</h1>
    <p role="status">{passed ? TEXT.round.passedBody(snapshot.hits)
      : voided ? TEXT.round.pausedBody
      : TEXT.round.failedBody(snapshot.hits, snapshot.target)}</p>
    <div className="actions">
      {passed ? <button className="button primary" onClick={pass}>{TEXT.round.search}</button>
        : <><button className="button primary" onClick={retry}>{TEXT.round.retry}</button>{exit && <button className="button quiet" onClick={exit}>{TEXT.round.back}</button>}</>}
    </div>
  </section>
}

export function TargetRound({ pet, noTimer: initialNoTimer, onPass, onExit, pets, onChoosePet, onEarnSearch, hardUnlocked = false }: {
  // Without onExit (the guarded meadow), a failed round only offers Try again.
  pet: RoundPet; noTimer?: boolean; onPass: () => void; onExit?: () => void
  // Persist the earned search at victory, independently of result-screen navigation.
  onEarnSearch?: (level: Level) => void; hardUnlocked?: boolean
  // Owned pets for "Choose your pet"; the caller saves the choice.
  pets?: ActivePet[]; onChoosePet?: (name: ActivePetName) => void
}) {
  const [phase, setPhase] = useState<Phase>('intro')
  // Easy is removed. noTimer is retained only for the explicit round preview.
  const noTimer = initialNoTimer ?? false
  const [level, setLevelState] = useState<Level>('normal')
  const setLevel = (value: Level) => { if (value === 'normal' || hardUnlocked) setLevelState(value) }
  const [round, setRound] = useState(0)
  const [snapshot, setSnapshot] = useState<RoundSnapshot | null>(null)
  const [stamps, setStamps] = useState<Stamp[]>([])
  const [bonks, setBonks] = useState<Bonk[]>([])
  const [escapes, setEscapes] = useState<Bonk[]>([])
  const [goblinRadius, setGoblinRadius] = useState<number>(GOBLIN_RADIUS.compact)
  const [areaSize, setAreaSize] = useState({ width: 0, height: 0 })
  const area = useRef<HTMLDivElement>(null)
  const engine = useRef<ReturnType<typeof createTargetRound> | null>(null)
  const earnedSearch = useRef(false)
  useEffect(() => {
    if (snapshot?.status === 'passed' && !earnedSearch.current) {
      earnedSearch.current = true
      onEarnSearch?.(level)
    }
  }, [snapshot?.status, onEarnSearch, level])
  const effectId = useRef(0)
  const hitIds = useRef(new Set<number>())
  const paw = pawRadius(pet.tier)
  usePreloadRoundArt()

  useEffect(() => {
    if (phase !== 'playing') return
    const element = area.current!
    const measure = () => {
      const { width, height } = element.getBoundingClientRect()
      const radius = width >= DESKTOP_MIN_WIDTH ? GOBLIN_RADIUS.regular : GOBLIN_RADIUS.compact
      return { size: { width, height }, radius }
    }
    const first = measure()
    setGoblinRadius(first.radius); setAreaSize(first.size)
    const game = createTargetRound({ area: first.size, goblinRadius: first.radius, pawTier: pet.tier, noTimer, ...(level === 'hard' ? { config: HARD_ROUND } : {}) })
    engine.current = game
    setSnapshot(game.start(performance.now()))
    const resize = new ResizeObserver(() => { const next = measure(); game.resize(next.size, next.radius); setGoblinRadius(next.radius); setAreaSize(next.size) })
    resize.observe(element)
    // Switching away voids the round so it can't be paused for advantage.
    const leave = () => { setSnapshot(game.void(performance.now())); setPhase('result') }
    const onVisibility = () => { if (document.hidden) leave() }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', leave)
    let frame = 0
    let previous = game.tick(performance.now())
    const loop = () => {
      const now = performance.now()
      const next = game.tick(now)
      // A goblin that left without a hit (escaped grows) runs away on screen.
      if (next.status === 'running' && next.escaped > previous.escaped) {
        const { width, height } = element.getBoundingClientRect()
        const gone = previous.goblins.filter(g => !hitIds.current.has(g.id) && !next.goblins.some(n => n.id === g.id))
        setEscapes(list => [...list, ...gone.map(g => ({ id: ++effectId.current, x: g.x * width, y: g.y * height, at: now, variant: goblinVariant(g.id) }))])
      }
      previous = next
      setSnapshot(next)
      setStamps(list => list.filter(s => now - s.at < PAW_STAMP_MS))
      setBonks(list => list.filter(b => now - b.at < EFFECT_MS))
      setEscapes(list => list.filter(e => now - e.at < EFFECT_MS))
      if (next.status === 'running') frame = requestAnimationFrame(loop)
      else setPhase('result')
    }
    frame = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', leave)
    }
  }, [phase, round, pet.tier, noTimer, level])

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const game = engine.current
    if (!game) return
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    const now = performance.now()
    const { goblin, snapshot: next } = game.hit(now, point)
    setSnapshot(next)
    setStamps(list => [...list, { id: ++effectId.current, ...point, at: now }])
    if (goblin) hitIds.current.add(goblin.id)
    if (goblin) setBonks(list => [...list, { id: ++effectId.current, x: goblin.x * rect.width, y: goblin.y * rect.height, at: now, variant: goblinVariant(goblin.id) }])
    if (next.status !== 'running') setPhase('result')
  }
  function start() { earnedSearch.current = false; hitIds.current.clear(); setStamps([]); setBonks([]); setEscapes([]); setSnapshot(null); setRound(n => n + 1); setPhase('playing') }

  if (phase === 'intro') return <main className="content round"><RoundIntro pet={pet} start={start} level={level} setLevel={setLevel} hardUnlocked={hardUnlocked} {...(pets && onChoosePet ? { pets, choosePet: onChoosePet } : {})} /></main>
  if (phase === 'result' && snapshot) return <main className="content round"><RoundResult snapshot={snapshot} retry={start} pass={onPass} exit={onExit} /></main>
  const { width, height } = areaSize
  return <main className="content round">
    <h1 className="sr-only">{TEXT.round.playingTitle}</h1>
    {snapshot && <RoundHud pet={pet} snapshot={snapshot} />}
    <div ref={area} className="round-area" onPointerDown={onPointerDown} aria-label={TEXT.round.areaLabel} role="application">
      {snapshot?.goblins.map(g => <span key={g.id} className="round-goblin" style={{ left: g.x * width, top: g.y * height }}>
        <GoblinSprite size={goblinRadius * 2} variant={goblinVariant(g.id)} state={snapshot.elapsedMs - g.appearedAt < APPEAR_MS ? 'appear' : 'idle'} /></span>)}
      {escapes.map(e => <span key={e.id} className="round-escape" style={{ left: e.x, top: e.y }}><GoblinSprite size={goblinRadius * 2} variant={e.variant} state="escape" /></span>)}
      {bonks.map(b => <span key={b.id} className="round-bonk" style={{ left: b.x, top: b.y }}><GoblinSprite size={goblinRadius * 2} variant={b.variant} state="hit" /></span>)}
      {stamps.map(s => <span key={s.id} className="round-stamp" style={{ left: s.x, top: s.y }}><PawStamp tier={pet.tier} radius={paw} /></span>)}
    </div>
    <span className="sr-only" role="status">{snapshot ? TEXT.round.liveStatus(snapshot.hits, snapshot.target) : ''}</span>
  </main>
}
