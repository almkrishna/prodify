import { useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { SESSION_EXPIRED_EVENT } from '../../../core/api/httpClient'
import { tokenStorage } from '../../../core/storage/tokenStorage'
import { authService } from '../services/authService'
import type { LoginInput, RegisterInput, User } from '../types/auth'
import { AuthContext, type AuthContextValue } from './authContextValue'

type AuthProviderProps = {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function restoreSession() {
      const token = tokenStorage.get()

      if (!token) {
        setIsInitializing(false)
        return
      }

      try {
        const currentUser = await authService.getCurrentUser()
        if (isMounted) {
          setUser(currentUser)
        }
      } catch {
        tokenStorage.clear()
        if (isMounted) {
          setUser(null)
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false)
        }
      }
    }

    void restoreSession()

    return () => {
      isMounted = false
    }
  }, [])

  // The HTTP client fires this when a protected call returns 401 (expired token, password changed).
  useEffect(() => {
    function handleExpired() {
      setUser(null)
      queryClient.clear()
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired)
  }, [queryClient])

  const login = useCallback(async (payload: LoginInput) => {
    const result = await authService.login(payload)
    tokenStorage.set(result.accessToken)
    setUser(result.user)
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
      setUser(null)
      queryClient.clear()
    }
  }, [queryClient])

  const updateUser = useCallback((nextUser: User) => {
    setUser(nextUser)
  }, [])

  const applyToken = useCallback((token: string) => {
    tokenStorage.set(token)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isInitializing,
      login,
      register,
      logout,
      updateUser,
      applyToken,
    }),
    [applyToken, isInitializing, login, logout, register, updateUser, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
