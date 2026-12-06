import { useSyncExternalStore } from 'react'

// Tiny hash router. Hash routing needs no server rewrites, so the same build
// works on any static host (and inside a Capacitor wrapper later).
// Routes look like  #/session/abc  or  #/library?muscle=chest

export interface Route {
  path: string // e.g. '/session/abc'
  parts: string[] // ['session', 'abc']
  query: URLSearchParams
}

function parse(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [p, q = ''] = raw.split('?')
  const path = p.startsWith('/') ? p : '/' + p
  return { path, parts: path.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(q) }
}

let current = parse()
const listeners = new Set<() => void>()
window.addEventListener('hashchange', () => {
  current = parse()
  listeners.forEach((l) => l())
})

export function useRoute(): Route {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current,
  )
}

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const hash = '#' + (to.startsWith('/') ? to : '/' + to)
  if (opts.replace) {
    history.replaceState(null, '', hash)
    current = parse()
    listeners.forEach((l) => l())
  } else {
    window.location.hash = hash
  }
}

export function back(fallback = '/') {
  if (history.length > 1) history.back()
  else navigate(fallback, { replace: true })
}
