import { useEffect, useRef } from 'react'

// Moves focus to a screen's heading when the screen mounts, so keyboard and
// screen-reader users continue from the new content instead of the page body.
export function useFocusHeading<T extends HTMLElement = HTMLHeadingElement>() {
  const ref = useRef<T>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return ref
}
