import { createContext } from 'react'

import type { LoginInput, RegisterInput, User } from '../types/auth'

export type AuthContextValue = {
  user: User | null
  isAuthenticated: boolean
  isInitializing: boolean
  /** Why a stored session could not be checked (server down); it is kept, not discarded. */
  restoreError: unknown
  retryRestore: () => void
  login: (payload: LoginInput) => Promise<void>
  register: (payload: RegisterInput) => Promise<void>
  logout: () => Promise<void>
  /** Replace the cached user after a profile or preferences change. */
  updateUser: (user: User) => void
  /** Swap the access token (used after a password change invalidates the old one). */
  applyToken: (token: string) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
