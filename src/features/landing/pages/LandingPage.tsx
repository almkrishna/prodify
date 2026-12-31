import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'

import { useAuth } from '../../auth/context/useAuth'
import { LandingSections } from '../components/LandingSections'
import { ShaderHero } from '../components/ShaderHero'

export function LandingPage() {
  const { isAuthenticated, isInitializing } = useAuth()

  useEffect(() => {
    document.title = 'Prodify: Personal Productivity Intelligence Platform'
  }, [])

  if (isInitializing) {
    return <div className="min-h-screen bg-black" aria-busy="true" />
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <main>
      <ShaderHero />
      <LandingSections />
    </main>
  )
}
