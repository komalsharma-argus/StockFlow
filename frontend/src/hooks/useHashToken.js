import { useEffect, useState } from 'react'

// Email links look like  /reset-password#token=...
// The token is after the "#", so browsers never send it to a server. We read it
// once, then remove it from the address bar so it does not linger in the history.
export function useHashToken() {
  const [token] = useState(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    return params.get('token') ?? ''
  })

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
  }, [])

  return token
}
