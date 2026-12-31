import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type {
  DeleteAccountPayload,
  PasswordChangeResult,
  PasswordPayload,
  PreferencesPayload,
  ProfilePayload,
  SettingsUser,
} from '../types/settings'

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export const settingsService = {
  async getProfile(): Promise<SettingsUser> {
    const response = await httpClient.get<ApiResponse<SettingsUser>>('/settings/profile')
    return unwrapResponse(response.data)
  },

  async updateProfile(payload: ProfilePayload): Promise<SettingsUser> {
    const response = await httpClient.put<ApiResponse<SettingsUser>>('/settings/profile', payload)
    return unwrapResponse(response.data)
  },

  async changePassword(payload: PasswordPayload): Promise<PasswordChangeResult> {
    const response = await httpClient.put<ApiResponse<PasswordChangeResult>>(
      '/settings/password',
      payload,
    )
    return unwrapResponse(response.data)
  },

  async updatePreferences(payload: PreferencesPayload): Promise<SettingsUser> {
    const response = await httpClient.put<ApiResponse<SettingsUser>>(
      '/settings/preferences',
      payload,
    )
    return unwrapResponse(response.data)
  },

  async downloadJson(): Promise<void> {
    const response = await httpClient.get('/settings/export', { responseType: 'blob' })
    const stamp = new Date().toISOString().slice(0, 10)
    triggerDownload(response.data as Blob, `prodify-export-${stamp}.json`)
  },

  async downloadCsv(): Promise<void> {
    const response = await httpClient.get('/settings/export.csv', { responseType: 'blob' })
    const stamp = new Date().toISOString().slice(0, 10)
    triggerDownload(response.data as Blob, `prodify-activities-${stamp}.csv`)
  },

  async deleteAccount(payload: DeleteAccountPayload): Promise<void> {
    await httpClient.delete('/settings/account', { data: payload })
  },
}
