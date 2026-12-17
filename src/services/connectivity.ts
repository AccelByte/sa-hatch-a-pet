import { useSyncExternalStore } from 'react'

function subscribe(notify: () => void) {
  window.addEventListener('online', notify)
  window.addEventListener('offline', notify)
  return () => {
    window.removeEventListener('online', notify)
    window.removeEventListener('offline', notify)
  }
}
// This is a browser connectivity hint, not proof that AGS is reachable.
export function isOffline() { return globalThis.navigator?.onLine === false }
export function useOffline() { return useSyncExternalStore(subscribe, isOffline, () => false) }

export type FailureReason = 'network' | 'session' | 'forbidden' | 'busy' | 'service' | 'setup' | 'unknown'

// Classifies a failed AGS call so the UI can say what went wrong and whether
// retrying is likely to help. It never decides whether a reward was granted.
export function failureReason(error: unknown): FailureReason {
  if (error instanceof TypeError) return 'network'
  if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError')) return 'network'
  const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined
  if (typeof status !== 'number') return 'unknown'
  if (status === 401) return 'session'
  if (status === 403) return 'forbidden'
  if (status === 429) return 'busy'
  if (status >= 500) return 'service'
  if (status === 400 || status === 404) return 'setup'
  return 'unknown'
}
