// scripts/build-hosting.mjs fills these from VITE_AGS_BASE_URL and VITE_AGS_NAMESPACE.
// PROXY_ALLOWED_ORIGINS additionally allowlists browser origins (e.g. a static
// GitHub Pages mirror) that may call this proxy cross-origin.
const upstreamOrigin = globalThis.AGS_PROXY_CONFIG?.upstreamOrigin
const namespace = globalThis.AGS_PROXY_CONFIG?.namespace
const allowedOrigins = globalThis.AGS_PROXY_CONFIG?.allowedOrigins ?? []

function corsHeaders(origin) {
  if (!origin) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  }
}

// Same-origin requests always pass. Cross-origin requests pass only when the
// exact origin is allowlisted at build time.
function matchCorsOrigin(requestOrigin, selfOrigin) {
  if (!requestOrigin) return null
  if (requestOrigin === selfOrigin) return requestOrigin
  return allowedOrigins.includes(requestOrigin) ? requestOrigin : null
}

// Restrict forwarding to the public player APIs used by this game. AGS still
// validates the caller's player token and ownership on every protected request.
function allowed(path, method) {
  if (path === '/iam/v4/oauth/platforms/device/token') return method === 'POST'
  const platform = `/platform/public/namespaces/${namespace}/users/`
  const social = `/social/v[12]/public/namespaces/${namespace}/users/`
  if (method === 'GET' && new RegExp(`^${platform}[^/]+/entitlements$`).test(path)) return true
  if (method === 'PUT' && new RegExp(`^${platform}[^/]+/entitlements/[^/]+/decrement$`).test(path)) return true
  if (method === 'GET' && new RegExp(`^${social}me/statitems$`).test(path)) return true
  return ['GET', 'POST', 'PUT'].includes(method) && new RegExp(`^${social}[^/]+/stats/[^/]+/statitems(?:/value)?$`).test(path)
}

export async function proxyAgs(request, upstreamFetch = fetch) {
  if (!upstreamOrigin || !namespace) return new Response('Proxy is not configured', { status: 500 })
  const url = new URL(request.url)
  const path = url.pathname.slice('/ags-api'.length)
  const origin = request.headers.get('origin')
  const corsOrigin = matchCorsOrigin(origin, url.origin)
  if (origin && !corsOrigin) return new Response('Forbidden', { status: 403 })
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders(corsOrigin) })
  if (!allowed(path, request.method)) return new Response('Not found', { status: 404, headers: corsHeaders(corsOrigin) })
  const headers = new Headers({ Accept: 'application/json' })
  // Never forward Site cookies, hosting authorization, or arbitrary headers.
  for (const key of ['authorization', 'content-type']) {
    const value = request.headers.get(key)
    if (value) headers.set(key, value)
  }
  try {
    const response = await upstreamFetch(`${upstreamOrigin}${path}${url.search}`, {
      method: request.method,
      headers,
      ...(request.method === 'GET' ? {} : { body: await request.arrayBuffer() }),
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    })
    if (response.status >= 300 && response.status < 400) return new Response('Unexpected upstream redirect', { status: 502 })
    return new Response(response.body, {
      status: response.status,
      headers: {
        ...corsHeaders(corsOrigin),
        'Content-Type': response.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    })
  } catch {
    return Response.json({ error: 'Game service unavailable' }, { status: 502, headers: { ...corsHeaders(corsOrigin), 'Cache-Control': 'no-store' } })
  }
}
