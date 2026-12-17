import type { FailureReason } from '../services/connectivity.ts'
import { TEXT } from '../content/text.ts'

// The wording lives in src/content/text.ts (TEXT.failure).
export function failureHint(reason: FailureReason): string {
  return TEXT.failure.hints[reason]
}

export function loginTitle(reason: FailureReason): string {
  const titles = TEXT.failure.loginTitles
  switch (reason) {
    case 'busy': return titles.busy
    case 'service': return titles.service
    case 'forbidden':
    case 'setup': return titles.stuck
    default: return titles.other
  }
}
