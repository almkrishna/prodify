import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type { Goal, GoalList, GoalPayload, GoalStatus } from '../types/goal'

export const goalService = {
  async list(status?: GoalStatus | ''): Promise<GoalList> {
    const response = await httpClient.get<ApiResponse<GoalList>>('/goals', {
      params: status ? { status } : undefined,
    })
    return unwrapResponse(response.data)
  },

  async create(payload: GoalPayload): Promise<Goal> {
    const response = await httpClient.post<ApiResponse<Goal>>('/goals', payload)
    return unwrapResponse(response.data)
  },

  async update(goalId: number, payload: GoalPayload): Promise<Goal> {
    const response = await httpClient.put<ApiResponse<Goal>>(`/goals/${goalId}`, payload)
    return unwrapResponse(response.data)
  },

  async remove(goalId: number): Promise<void> {
    await httpClient.delete(`/goals/${goalId}`)
  },
}
