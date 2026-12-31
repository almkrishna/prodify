import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type { RecordReviewPayload, ReviewPrompts, WeeklyReview } from '../types/review'

export const reviewService = {
  async getWeekly(): Promise<WeeklyReview> {
    const response = await httpClient.get<ApiResponse<WeeklyReview>>('/review/weekly')
    return unwrapResponse(response.data)
  },

  async getPrompts(): Promise<ReviewPrompts> {
    const response = await httpClient.get<ApiResponse<ReviewPrompts>>('/review/prompts')
    return unwrapResponse(response.data)
  },

  async record(payload: RecordReviewPayload): Promise<void> {
    await httpClient.post('/review/prompts', payload)
  },
}
