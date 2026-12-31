import { Suspense } from 'react'
import { RouterProvider } from 'react-router-dom'

import { AppProviders } from './providers'
import { router } from './router'

function AppLoading() {
  return (
    <main className="auth-shell" aria-busy="true">
      <section className="auth-card">
        <p className="auth-muted">Loading Prodify…</p>
      </section>
    </main>
  )
}

export function App() {
  return (
    <AppProviders>
      <Suspense fallback={<AppLoading />}>
        <RouterProvider router={router} />
      </Suspense>
    </AppProviders>
  )
}
