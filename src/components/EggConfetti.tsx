import type { CSSProperties } from 'react'

// Decorative, deterministic particles. CSS ends the effect without controlling
// reward state, moving focus, or intercepting taps.
export function EggConfetti() {
  return <div className="egg-confetti" aria-hidden="true">
    {Array.from({ length: 28 }, (_, index) => <i key={index} style={{
      '--x': `${8 + (index * 31 % 84)}%`,
      '--drift': `${(index % 2 ? 1 : -1) * (25 + index % 5 * 15)}px`,
      '--spin': `${(index % 2 ? 1 : -1) * (180 + index % 4 * 90)}deg`,
      '--delay': `${150 + index % 7 * 35}ms`,
      '--color': ['#efb08a', '#f4dc83', '#96bd72', '#c8b8dc', '#78b7b4'][index % 5],
    } as CSSProperties} />)}
  </div>
}
