import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type {
  ActivityTrend,
  AnalyticsRange,
  HeatmapPoint,
  InsightsResponse,
  LanguageDistributionItem,
  SubjectDistributionItem,
} from '../types/analytics'

async function get<TData>(path: string, range: AnalyticsRange): Promise<TData> {
  const response = await httpClient.get<ApiResponse<TData>>(`/analytics/${path}`, {
    params: { range },
  })
  return unwrapResponse(response.data)
}

export const analyticsService = {
  getTrend: (range: AnalyticsRange) => get<ActivityTrend>('comparison', range),

  getSubjects: async (range: AnalyticsRange) =>
    (await get<{ items: SubjectDistributionItem[] }>('subjects', range)).items,

  getLanguages: async (range: AnalyticsRange) =>
    (await get<{ items: LanguageDistributionItem[] }>('languages', range)).items,

  /** Always the last twelve months, whatever range the charts show. */
  getHeatmap: async () => (await get<{ items: HeatmapPoint[] }>('heatmap', '12m')).items,

  getInsights: (range: AnalyticsRange) => get<InsightsResponse>('insights', range),
}
