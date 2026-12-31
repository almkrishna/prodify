import { httpClient } from '../../../core/api/httpClient'
import { unwrapResponse } from '../../../core/api/unwrap'
import type { ApiResponse } from '../../../shared/types/api'
import type {
  AnalyticsRange,
  CodingAnalyticsPoint,
  ComparisonAnalyticsPoint,
  HeatmapPoint,
  InsightsResponse,
  StudyAnalyticsPoint,
  SubjectDistributionItem,
  LanguageDistributionItem,
} from '../types/analytics'

type StudyAnalyticsResponse = { items: StudyAnalyticsPoint[] }
type CodingAnalyticsResponse = { items: CodingAnalyticsPoint[] }
type ComparisonAnalyticsResponse = { items: ComparisonAnalyticsPoint[] }
type SubjectDistributionResponse = { items: SubjectDistributionItem[] }
type LanguageDistributionResponse = { items: LanguageDistributionItem[] }
type HeatmapResponse = { items: HeatmapPoint[] }

export const analyticsService = {
  async getStudy(range: AnalyticsRange = '7d'): Promise<StudyAnalyticsPoint[]> {
    const response = await httpClient.get<ApiResponse<StudyAnalyticsResponse>>(
      `/analytics/study?range=${range}`,
    )
    return unwrapResponse(response.data).items
  },

  async getCoding(range: AnalyticsRange = '7d'): Promise<CodingAnalyticsPoint[]> {
    const response = await httpClient.get<ApiResponse<CodingAnalyticsResponse>>(
      `/analytics/coding?range=${range}`,
    )
    return unwrapResponse(response.data).items
  },

  async getComparison(range: AnalyticsRange = '7d'): Promise<ComparisonAnalyticsPoint[]> {
    const response = await httpClient.get<ApiResponse<ComparisonAnalyticsResponse>>(
      `/analytics/comparison?range=${range}`,
    )
    return unwrapResponse(response.data).items
  },

  async getSubjects(range: AnalyticsRange = '7d'): Promise<SubjectDistributionItem[]> {
    const response = await httpClient.get<ApiResponse<SubjectDistributionResponse>>(
      `/analytics/subjects?range=${range}`,
    )
    return unwrapResponse(response.data).items
  },

  async getLanguages(range: AnalyticsRange = '7d'): Promise<LanguageDistributionItem[]> {
    const response = await httpClient.get<ApiResponse<LanguageDistributionResponse>>(
      `/analytics/languages?range=${range}`,
    )
    return unwrapResponse(response.data).items
  },

  async getHeatmap(range: AnalyticsRange = 'year'): Promise<HeatmapPoint[]> {
    const response = await httpClient.get<ApiResponse<HeatmapResponse>>(
      `/analytics/heatmap?range=${range}`,
    )
    return unwrapResponse(response.data).items
  },

  async getInsights(range: AnalyticsRange = '7d'): Promise<InsightsResponse> {
    const response = await httpClient.get<ApiResponse<InsightsResponse>>(
      `/analytics/insights?range=${range}`,
    )
    return unwrapResponse(response.data)
  },
}
