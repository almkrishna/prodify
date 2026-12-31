import { Navigate, useLocation } from 'react-router-dom'

import { AppLayout } from '../../../shared/components/AppLayout'
import { QueryError } from '../../../shared/components/QueryError'
import { useAuth } from '../context/useAuth'

/** Guards every signed-in page and gives them their shared layout. */
export function ProtectedRoute() {
  const { isAuthenticated, isInitializing, restoreError, retryRestore } = useAuth()
  const location = useLocation()

  if (isInitializing) {
    return (
      <main className="auth-shell" aria-busy="true">
        <section className="auth-card">
          <p className="auth-muted">Checking your session…</p>
        </section>
      </main>
    )
  }

  if (restoreError) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <QueryError title="You are still signed in" error={restoreError} onRetry={retryRestore} />
        </section>
      </main>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <AppLayout />
}
