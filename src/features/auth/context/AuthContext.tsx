import { useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { SESSION_EXPIRED_EVENT } from '../../../core/api/httpClient'
import { shouldRenewToken } from '../../../core/storage/tokenLifetime'
import { AUTH_TOKEN_KEY, tokenStorage } from '../../../core/storage/tokenStorage'
import { authService } from '../services/authService'
import type { LoginInput, RegisterInput, User } from '../types/auth'
import { AuthContext, type AuthContextValue } from './authContextValue'

const RENEWAL_CHECK_MS = 60_000

type AuthProviderProps = {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)
  const [restoreError, setRestoreError] = useState<unknown>(null)
  const [restoreAttempt, setRestoreAttempt] = useState(0)

  useEffect(() => {
    let isCurrent = true

    async function restoreSession() {
      setRestoreError(null)
      setIsInitializing(true)
      try {
        const currentUser = tokenStorage.get() ? await authService.getCurrentUser() : null
        if (isCurrent) setUser(currentUser)
      } catch (error) {
        // A rejected token (401) has already been cleared by the HTTP client. Anything else
        // is a server or network problem, which is no reason to sign the user out.
        if (isCurrent && tokenStorage.get()) setRestoreError(error)
      } finally {
        if (isCurrent) setIsInitializing(false)
      }
    }

    void restoreSession()

    return () => {
      isCurrent = false
    }
  }, [restoreAttempt])

  const forgetSession = useCallback(() => {
    setUser(null)
    setRestoreError(null)
    queryClient.clear()
  }, [queryClient])

  // Signed out by the server (401) or in another tab.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === AUTH_TOKEN_KEY && event.newValue === null) forgetSession()
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, forgetSession)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, forgetSession)
      window.removeEventListener('storage', handleStorage)
    }
  }, [forgetSession])

  // Keep an active session alive: nobody should be signed out halfway through a form.
  const isAuthenticated = user !== null
  useEffect(() => {
    if (!isAuthenticated) return

    let isRenewing = false
    async function renewIfNeeded() {
      const token = tokenStorage.get()
      if (isRenewing || document.hidden || !token || !shouldRenewToken(token)) return
      isRenewing = true
      try {
        const session = await authService.refresh()
        // Skip when the user signed out or changed the password in the meantime.
        if (tokenStorage.get() === token) tokenStorage.set(session.accessToken)
      } catch {
        // Still valid for now; the next check tries again.
      } finally {
        isRenewing = false
      }
    }

    const check = () => void renewIfNeeded()
    check()
    const id = window.setInterval(check, RENEWAL_CHECK_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [isAuthenticated])

  const login = useCallback(async (payload: LoginInput) => {
    const session = await authService.login(payload)
    tokenStorage.set(session.accessToken)
    setRestoreError(null)
    setUser(session.user)
  }, [])

  const register = useCallback(async (payload: RegisterInput) => {
    await authService.register(payload)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch {
      // Logout is stateless on the server; clearing locally is what matters.
    } finally {
      tokenStorage.clear()
      forgetSession()
    }
  }, [forgetSession])

  const updateUser = useCallback((nextUser: User) => setUser(nextUser), [])
  const applyToken = useCallback((token: string) => tokenStorage.set(token), [])
  const retryRestore = useCallback(() => setRestoreAttempt((attempt) => attempt + 1), [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      isInitializing,
      restoreError,
      retryRestore,
      login,
      register,
      logout,
      updateUser,
      applyToken,
    }),
    [
      applyToken,
      isAuthenticated,
      isInitializing,
      login,
      logout,
      register,
      restoreError,
      retryRestore,
      updateUser,
      user,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
