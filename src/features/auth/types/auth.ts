export type User = {
  id: number
  name: string
  email: string
  theme_preference: string
  timezone: string
  weekly_target_days: number
  github_username: string | null
  created_at?: string
}

export type LoginInput = {
  email: string
  password: string
}

export type RegisterInput = {
  name: string
  email: string
  password: string
  /** IANA zone reported by the browser so "today" is right from the first session. */
  timezone?: string
}

export type AuthSession = {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: User
}
