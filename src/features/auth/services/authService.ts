import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type { AuthSession, LoginInput, RegisterInput, User } from '../types/auth'

type BackendAuthSession = {
  access_token: string
  user: User
}

function toSession(data: BackendAuthSession): AuthSession {
  return { accessToken: data.access_token, user: data.user }
}

export const authService = {
  async register(payload: RegisterInput): Promise<User> {
    const response = await httpClient.post<ApiResponse<User>>('/auth/register', payload)
    return unwrapResponse(response.data)
  },

  async login(payload: LoginInput): Promise<AuthSession> {
    const response = await httpClient.post<ApiResponse<BackendAuthSession>>('/auth/login', payload)
    return toSession(unwrapResponse(response.data))
  },

  /** Swaps a still-valid token for a fresh one, so active users stay signed in. */
  async refresh(): Promise<AuthSession> {
    const response = await httpClient.post<ApiResponse<BackendAuthSession>>('/auth/refresh')
    return toSession(unwrapResponse(response.data))
  },

  async getCurrentUser(): Promise<User> {
    const response = await httpClient.get<ApiResponse<User>>('/auth/me')
    return unwrapResponse(response.data)
  },

  async logout(): Promise<void> {
    await httpClient.post('/auth/logout')
  },
}
