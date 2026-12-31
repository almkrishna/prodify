import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { AppLayout } from '../../../shared/components/AppLayout'
import { useAuth } from '../context/useAuth'

type ProtectedRouteProps = {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isInitializing } = useAuth()
  const location = useLocation()

  if (isInitializing) {
    return (
      <main className="auth-shell">
        <section className="auth-card">
          <p className="auth-muted">Checking your session...</p>
        </section>
      </main>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <AppLayout>{children}</AppLayout>
}
