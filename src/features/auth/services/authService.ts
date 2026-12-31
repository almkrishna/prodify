import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type { AuthSession, LoginInput, RegisterInput, User } from '../types/auth'

type BackendAuthSession = {
  access_token: string
  token_type: string
  expires_in: number
  user: User
}

export const authService = {
  async register(payload: RegisterInput): Promise<User> {
    const response = await httpClient.post<ApiResponse<User>>('/auth/register', payload)
    return unwrapResponse(response.data)
  },

  async login(payload: LoginInput): Promise<AuthSession> {
    const response = await httpClient.post<ApiResponse<BackendAuthSession>>('/auth/login', payload)
    const data = unwrapResponse(response.data)

    return {
      accessToken: data.access_token,
      tokenType: data.token_type,
      expiresIn: data.expires_in,
      user: data.user,
    }
  },

  async getCurrentUser(): Promise<User> {
    const response = await httpClient.get<ApiResponse<User>>('/auth/me')
    return unwrapResponse(response.data)
  },

  async logout(): Promise<void> {
    await httpClient.post('/auth/logout')
  },
}
