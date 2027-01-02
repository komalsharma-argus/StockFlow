import { useEffect } from 'react'

// Calls handler when a click lands outside the element, while `active` is true.
export function useClickOutside(ref, handler, active = true) {
  useEffect(() => {
    if (!active) return
    const onDown = (event) => {
      if (ref.current && !ref.current.contains(event.target)) handler(event)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [ref, handler, active])
}
