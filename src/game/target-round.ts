import type { PETS } from './pets.ts'

// Goblin target round. Pure game logic: no timers, DOM, or network.
// The screen drives it with the current time (tick/hit), so tests are exact
// and a backgrounded tab can't skew it. The round only gates a search; it
// never touches rewards.

export type PawTier = 'Starter' | (typeof PETS)[number]['rarity']

// Paw size relative to the Dog's (prototype spec, "Paw size by tier"). The
// Dragon is deliberately overpowered (user decision 2026-10-01).
export const PAW_SCALE: Record<PawTier, number> = {
  Starter: 1, Common: 1.15, Uncommon: 1.3, Rare: 1.45, Epic: 1.6, Legendary: 1.8, Mythic: 3,
}
export const BASE_PAW_RADIUS = 12
// Goblin hit-area radius in CSS px: 64 px across on phones, 76 px on desktop.
export const GOBLIN_RADIUS = { compact: 32, regular: 38 } as const
export const pawRadius = (tier: PawTier) => BASE_PAW_RADIUS * PAW_SCALE[tier]

// Casual tuning confirmed 2026-09-30.
export const ROUND = {
  durationMs: 30_000,
  goblinCount: 25,
  firstSpawnMs: 500,
  spawnIntervalMs: 1_145, // the 25th goblin appears at 27.98 s
  lifetimeMs: 2_000,
  maxVisible: 2,
  passHits: 15,
  respawnDelayMs: 400, // pause after a slot frees when a spawn was waiting for it
} as const
export type RoundConfig = { -readonly [K in keyof typeof ROUND]: number }

export type Area = { width: number; height: number }
export type Point = { x: number; y: number }
// x and y are the goblin's centre as fractions of the play area, so a resize
// keeps goblins in place. Times are milliseconds since the round started.
export type Goblin = { id: number; x: number; y: number; appearedAt: number; expiresAt: number | null }
export type RoundStatus = 'ready' | 'running' | 'passed' | 'failed' | 'voided'
export type RoundSnapshot = {
  status: RoundStatus; noTimer: boolean; elapsedMs: number; remainingMs: number | null
  hits: number; target: number; misses: number; spawned: number; escaped: number; goblins: readonly Goblin[]
}

export function createTargetRound({ area, goblinRadius, pawTier, noTimer = false, random = Math.random, config }: {
  area: Area; goblinRadius: number; pawTier: PawTier
  noTimer?: boolean; random?: () => number; config?: Partial<RoundConfig>
}) {
  const c: RoundConfig = { ...ROUND, ...config }
  let size = area, radius = goblinRadius
  let status: RoundStatus = 'ready'
  let startedAt = 0, endedAt: number | null = null
  let hits = 0, misses = 0, spawned = 0, escaped = 0, nextAllowedAt = 0
  let goblins: Goblin[] = []

  const elapsed = (now: number) => (endedAt ?? now - startedAt)
  const scheduledSpawn = () => c.firstSpawnMs + spawned * c.spawnIntervalMs
  function nextSpawnAt() {
    if (spawned >= c.goblinCount || goblins.length >= c.maxVisible) return Infinity
    return Math.max(scheduledSpawn(), nextAllowedAt)
  }
  function nextEscapeAt() {
    return goblins.reduce((soonest, g) => g.expiresAt === null ? soonest : Math.min(soonest, g.expiresAt), Infinity)
  }
  function end(next: 'passed' | 'failed', at: number) { status = next; endedAt = at; goblins = [] }
  // A slot freeing while a spawn is overdue gives the player a short breather.
  function freed(at: number) {
    if (spawned < c.goblinCount && scheduledSpawn() <= at) nextAllowedAt = at + c.respawnDelayMs
  }
  function place(): Pick<Goblin, 'x' | 'y'> {
    const { width, height } = size
    const along = (span: number) => (radius + random() * Math.max(0, span - 2 * radius)) / span
    let best = { x: along(width), y: along(height) }
    // Keep goblins apart so one paw can't easily cover both.
    for (let attempt = 0; attempt < 12; attempt++) {
      const candidate = attempt === 0 ? best : { x: along(width), y: along(height) }
      const clear = goblins.every(g => Math.hypot((g.x - candidate.x) * width, (g.y - candidate.y) * height) >= 2 * radius + 8)
      best = candidate
      if (clear) break
    }
    return best
  }
  // Processes spawns, escapes, and the deadline in time order up to `t`.
  function advance(t: number) {
    while (status === 'running') {
      const escapeAt = nextEscapeAt(), spawnAt = nextSpawnAt(), deadline = noTimer ? Infinity : c.durationMs
      const next = Math.min(escapeAt, spawnAt, deadline)
      if (next > t) return
      if (next === escapeAt) {
        const before = goblins.length
        goblins = goblins.filter(g => g.expiresAt !== next)
        escaped += before - goblins.length
        freed(next)
        // Fail as soon as the target can no longer be reached.
        if (escaped > c.goblinCount - c.passHits) end('failed', next)
      } else if (next === spawnAt) {
        spawned++
        goblins.push({ id: spawned, ...place(), appearedAt: next, expiresAt: noTimer ? null : next + c.lifetimeMs })
      } else {
        end(hits >= c.passHits ? 'passed' : 'failed', deadline)
      }
    }
  }
  const snapshot = (now: number): RoundSnapshot => {
    const t = status === 'ready' ? 0 : elapsed(now)
    return {
      status, noTimer, elapsedMs: t, remainingMs: noTimer ? null : Math.max(0, c.durationMs - t),
      hits, target: c.passHits, misses, spawned, escaped, goblins: [...goblins],
    }
  }

  return {
    start(now: number) {
      if (status !== 'ready') return snapshot(now)
      status = 'running'; startedAt = now
      advance(0)
      return snapshot(now)
    },
    tick(now: number) {
      if (status === 'running') advance(now - startedAt)
      return snapshot(now)
    },
    // `point` is in play-area CSS px. Returns the goblin hit, if any.
    hit(now: number, point: Point) {
      if (status !== 'running') return { goblin: null, snapshot: snapshot(now) }
      const t = now - startedAt
      advance(t)
      if (status !== 'running') return { goblin: null, snapshot: snapshot(now) }
      const reach = radius + pawRadius(pawTier)
      const inReach = goblins.filter(g => Math.hypot(g.x * size.width - point.x, g.y * size.height - point.y) <= reach)
      // One paw hits one goblin: the most recently appeared.
      const goblin = inReach.sort((a, b) => b.appearedAt - a.appearedAt || b.id - a.id)[0] ?? null
      if (!goblin) { misses++; return { goblin: null, snapshot: snapshot(now) } }
      goblins = goblins.filter(g => g !== goblin)
      hits++
      freed(t)
      if (hits >= c.passHits) end('passed', t)
      return { goblin, snapshot: snapshot(now) }
    },
    // Called when the page is hidden or loses focus; a voided round never passes.
    void(now: number) {
      if (status === 'running') endedAt = now - startedAt
      else if (status === 'ready') endedAt = 0
      else return snapshot(now)
      status = 'voided'; goblins = []
      return snapshot(now)
    },
    resize(next: Area, nextGoblinRadius = radius) { size = next; radius = nextGoblinRadius },
    snapshot,
  }
}
