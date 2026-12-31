import { Navigate } from 'react-router-dom'

import { useAuth } from '../../auth/context/useAuth'
import { ShaderHero } from '../components/ShaderHero'

export function LandingPage() {
  const { isAuthenticated, isInitializing } = useAuth()

  if (isInitializing) {
    return <div className="min-h-screen bg-black" aria-busy="true" />
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return <ShaderHero />
}
