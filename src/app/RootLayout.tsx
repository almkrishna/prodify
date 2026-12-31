import { Suspense, useEffect } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'

const FIND_ANCHOR_MS = 3_000

/** Opens a new page at the top, or at its #anchor once lazy content has rendered. */
function useScrollToTarget() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (!hash) {
      if (navigationType !== 'POP') window.scrollTo(0, 0)
      return
    }

    const id = decodeURIComponent(hash.slice(1))
    const reveal = () => {
      const target = document.getElementById(id)
      target?.scrollIntoView({ block: 'start' })
      return target !== null
    }
    if (reveal()) return

    const observer = new MutationObserver(() => {
      if (reveal()) observer.disconnect()
    })
    observer.observe(document.body, { childList: true, subtree: true })
    const giveUp = window.setTimeout(() => observer.disconnect(), FIND_ANCHOR_MS)
    return () => {
      observer.disconnect()
      window.clearTimeout(giveUp)
    }
  }, [hash, navigationType, pathname])
}

export function RootLayout() {
  useScrollToTarget()

  return (
    <Suspense
      fallback={
        <main className="auth-shell" aria-busy="true">
          <span className="sr-only">Loading Prodify…</span>
        </main>
      }
    >
      <Outlet />
    </Suspense>
  )
}
