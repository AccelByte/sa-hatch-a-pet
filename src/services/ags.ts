import type { AgsConfig } from '../config/ags.ts'

type TokenResponse = {
  access_token?: string
  user_id?: string
}

export type PlayerSession = {
  accessToken: string
  userId: string
}

export type Entitlement = Record<string, unknown>

export class AgsRequestError extends Error {
  constructor(public readonly kind: 'login' | 'collection', message: string, public readonly status?: number) {
    super(message)
    this.name = 'AgsRequestError'
  }
}

function decodeSubject(token: string): string | undefined {
  try {
    const payload = token.split('.')[1]
    if (!payload) return undefined
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const claims = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))) as { sub?: string }
    return claims.sub
  } catch {
    return undefined
  }
}

export async function loginWithDevice(config: AgsConfig, deviceId: string): Promise<PlayerSession> {
  const form = new URLSearchParams({
    client_id: config.clientId,
    device_id: deviceId,
    createHeadless: 'true',
    skipSetCookie: 'true',
  })

  const response = await fetch(`${config.apiUrl}/iam/v4/oauth/platforms/device/token`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Basic ${btoa(`${config.clientId}:`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form,
    signal: AbortSignal.timeout(10_000),
  })

  if (!response.ok) throw new AgsRequestError('login', 'Device login failed.', response.status)
  const body = await response.json() as TokenResponse
  const userId = body.user_id ?? (body.access_token ? decodeSubject(body.access_token) : undefined)
  if (!body.access_token || !userId) throw new AgsRequestError('login', 'Device login returned an incomplete session.')
  return { accessToken: body.access_token, userId }
}

export async function listEntitlements(config: AgsConfig, session: PlayerSession, signal?: AbortSignal): Promise<Entitlement[]> {
  const path = `${config.apiUrl}/platform/public/namespaces/${encodeURIComponent(config.namespace)}/users/${encodeURIComponent(session.userId)}/entitlements`
  const records: Entitlement[] = []
  const limit = 100
  let offset = 0
  for (let page = 0; page < 1000; page++) {
    const response = await fetch(`${path}?limit=${limit}&offset=${offset}`, { headers: { Accept: 'application/json', Authorization: `Bearer ${session.accessToken}` }, ...(signal ? { signal } : {}) })
    if (!response.ok) throw new AgsRequestError('collection', 'Collection loading failed.', response.status)
    let body: unknown
    try { body = await response.json() } catch { throw new AgsRequestError('collection', 'Invalid collection response.') }
    const envelope = body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : undefined
    const rows = Array.isArray(body) ? body : envelope?.data
    if (!Array.isArray(rows) || rows.some(row => !row || typeof row !== 'object' || Array.isArray(row))) {
      throw new AgsRequestError('collection', 'Invalid collection response.')
    }
    records.push(...rows as Entitlement[])
    const paging = envelope?.paging
    if (paging !== undefined && (!paging || typeof paging !== 'object' || Array.isArray(paging))) throw new AgsRequestError('collection', 'Invalid pagination.')
    const next = (paging as Record<string, unknown> | undefined)?.next
    if (next !== undefined && next !== null && typeof next !== 'string') throw new AgsRequestError('collection', 'Invalid pagination.')
    if (typeof next === 'string' && next.length > 0) {
      // Only take the cursor offset. Never send a player token to a server-provided URL.
      let nextOffset: number
      try {
        const raw = new URL(next, 'https://pagination.invalid').searchParams.get('offset')
        nextOffset = raw !== null && /^\d+$/.test(raw) ? Number(raw) : NaN
      } catch { nextOffset = NaN }
      if (!Number.isSafeInteger(nextOffset) || nextOffset <= offset || rows.length === 0) throw new AgsRequestError('collection', 'Invalid pagination.')
      offset = nextOffset
    } else if (rows.length === limit) {
      offset += limit
    } else {
      return records
    }
  }
  throw new AgsRequestError('collection', 'Collection pagination exceeded its safety limit.')
}

export async function listEntitlementsWithRecovery(
  config: AgsConfig,
  deviceId: string,
  session: PlayerSession,
): Promise<{ session: PlayerSession; entitlements: Entitlement[] }> {
  try {
    return { session, entitlements: await listEntitlements(config, session, AbortSignal.timeout(10_000)) }
  } catch (error) {
    if (!(error instanceof AgsRequestError) || error.status !== 401) throw error
    const renewedSession = await loginWithDevice(config, deviceId)
    if (renewedSession.userId !== session.userId) throw new AgsRequestError('collection', 'Recovered session belongs to a different player.')
    return { session: renewedSession, entitlements: await listEntitlements(config, renewedSession, AbortSignal.timeout(10_000)) }
  }
}
