import { readFile, writeFile, mkdir, cp, access, rm } from 'node:fs/promises'
import { loadEnv } from 'vite'

// Vite emits the browser bundle in dist/client; Sites serves those static files.
// Keep the HTML available to the Worker for the root/SPA document request.
const env = loadEnv('production', process.cwd(), 'VITE_AGS_')
const upstreamOrigin = env.VITE_AGS_BASE_URL?.replace(/\/$/, '')
const namespace = env.VITE_AGS_NAMESPACE
if (!upstreamOrigin?.startsWith('https://') || !/^[a-z0-9-]+$/.test(namespace ?? '')) {
  throw new Error('Set VITE_AGS_BASE_URL (https) and VITE_AGS_NAMESPACE before building. See .env.example.')
}
const config = `globalThis.AGS_PROXY_CONFIG = ${JSON.stringify({
  upstreamOrigin,
  namespace,
  ...(process.env.PROXY_ALLOWED_ORIGINS
    ? { allowedOrigins: process.env.PROXY_ALLOWED_ORIGINS.split(',').map(s => s.trim()).filter(Boolean) }
    : {}),
})};\n`
const html = await readFile('dist/client/index.html', 'utf8')
const proxy = await readFile('server/ags-proxy.js', 'utf8')
await mkdir('dist/server', { recursive: true })
await writeFile('dist/server/index.js', `${config}${proxy}\nconst html = ${JSON.stringify(html)};\nexport default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith('/ags-api/')) return proxyAgs(request);
    if (path === '/' || path === '/index.html') return new Response(request.method === 'HEAD' ? null : html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  }
};\n`)
// The hosting manifest belongs to one deployment. Forks without it still build,
// and a stale copy from an earlier build is never left behind.
await rm('dist/.openai', { recursive: true, force: true })
try {
  await access('.openai/hosting.json')
  await mkdir('dist/.openai', { recursive: true })
  await cp('.openai/hosting.json', 'dist/.openai/hosting.json')
} catch { /* no hosting manifest */ }
