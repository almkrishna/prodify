import type { User } from '../../auth/types/auth'

export type ProfilePayload = {
  name: string
  email: string
}

export type PasswordPayload = {
  current_password: string
  new_password: string
}

export type PasswordChangeResult = {
  access_token: string
  token_type: string
  expires_in: number
}

export type PreferencesPayload = {
  theme_preference: 'dark' | 'system'
  timezone: string
  weekly_target_days: number
  github_username: string | null
}

export type DeleteAccountPayload = {
  password: string
  confirmation: string
}

export type SettingsUser = User & { created_at: string }
