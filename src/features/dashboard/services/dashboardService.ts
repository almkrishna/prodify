import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type { DashboardData } from '../types/dashboard'

export const dashboardService = {
  async getDashboard(): Promise<DashboardData> {
    const response = await httpClient.get<ApiResponse<DashboardData>>('/dashboard')
    return unwrapResponse(response.data)
  },
}
