import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type {
  Activity,
  ActivityDefaults,
  ActivityFilters,
  ActivityList,
  ActivityPayload,
  ActivityVocabulary,
  CodingDetails,
  CodingDetailsPayload,
  GitHubSuggestions,
} from '../types/activity'

function buildParams(filters: ActivityFilters) {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
  )
}

export const activityService = {
  async list(filters: ActivityFilters): Promise<ActivityList> {
    const response = await httpClient.get<ApiResponse<ActivityList>>('/activities', {
      params: buildParams(filters),
    })
    return unwrapResponse(response.data)
  },

  async getDefaults(): Promise<ActivityDefaults[]> {
    const response = await httpClient.get<ApiResponse<ActivityDefaults[]>>('/activities/defaults')
    return unwrapResponse(response.data)
  },

  async getVocabulary(): Promise<ActivityVocabulary> {
    const response = await httpClient.get<ApiResponse<ActivityVocabulary>>('/activities/vocabulary')
    return unwrapResponse(response.data)
  },

  async create(payload: ActivityPayload): Promise<Activity> {
    const response = await httpClient.post<ApiResponse<Activity>>('/activities', payload)
    return unwrapResponse(response.data)
  },

  async update(activityId: number, payload: Partial<ActivityPayload>): Promise<Activity> {
    const response = await httpClient.put<ApiResponse<Activity>>(
      `/activities/${activityId}`,
      payload,
    )
    return unwrapResponse(response.data)
  },

  async remove(activityId: number): Promise<void> {
    await httpClient.delete(`/activities/${activityId}`)
  },

  /** Undo a delete. */
  async restore(activityId: number): Promise<Activity> {
    const response = await httpClient.post<ApiResponse<Activity>>(
      `/activities/${activityId}/restore`,
    )
    return unwrapResponse(response.data)
  },

  async createCodingDetails(
    activityId: number,
    payload: CodingDetailsPayload,
  ): Promise<CodingDetails> {
    const response = await httpClient.post<ApiResponse<CodingDetails>>(
      `/activities/${activityId}/coding`,
      payload,
    )
    return unwrapResponse(response.data)
  },

  async updateCodingDetails(
    activityId: number,
    payload: CodingDetailsPayload,
  ): Promise<CodingDetails> {
    const response = await httpClient.put<ApiResponse<CodingDetails>>(
      `/activities/${activityId}/coding`,
      payload,
    )
    return unwrapResponse(response.data)
  },

  async removeCodingDetails(activityId: number): Promise<void> {
    await httpClient.delete(`/activities/${activityId}/coding`)
  },

  async getGitHubSuggestions(): Promise<GitHubSuggestions> {
    const response = await httpClient.get<ApiResponse<GitHubSuggestions>>(
      '/integrations/github/suggestions',
    )
    return unwrapResponse(response.data)
  },
}
