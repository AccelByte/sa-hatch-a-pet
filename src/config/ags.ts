export type AgsConfig = {
  baseUrl: string
  apiUrl: string
  namespace: string
  clientId: string
}

export function getAgsConfig(): AgsConfig {
  const baseUrl = import.meta.env.VITE_AGS_BASE_URL?.replace(/\/$/, '')
  const namespace = import.meta.env.VITE_AGS_NAMESPACE
  const clientId = import.meta.env.VITE_AGS_CLIENT_ID

  if (!baseUrl || !namespace || !clientId) {
    throw new Error('Missing public AGS configuration. Copy .env.example to .env.local.')
  }

  // Same-origin proxy by default. A static mirror (e.g. GitHub Pages) sets
  // VITE_AGS_API_URL to the hosted proxy, which must allowlist that origin.
  const apiUrl = import.meta.env.VITE_AGS_API_URL?.replace(/\/$/, '') || '/ags-api'
  return { baseUrl, apiUrl, namespace, clientId }
}
