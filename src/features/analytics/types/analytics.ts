export type AnalyticsRange = '7d' | '30d' | '90d' | '12m' | 'all'

export type Granularity = 'day' | 'week' | 'month'

export type ActivityTrend = {
  granularity: Granularity
  start_date: string
  end_date: string
  /** One item per bucket, quiet ones included; empty when nothing was logged. */
  items: TrendPoint[]
}

export type TrendPoint = {
  /** First day of the bucket. */
  activity_date: string
  study_minutes: number
  coding_minutes: number
  problems_solved: number
}

export type SubjectDistributionItem = {
  subject: string
  total_minutes: number
  percentage: number
}

export type LanguageDistributionItem = {
  language: string
  total_minutes: number
  problems_solved: number
  percentage: number
}

export type HeatmapPoint = {
  activity_date: string
  total_minutes: number
  /** 0 nothing, 1 under 30 min, 2 under 1 h, 3 under 2 h, 4 two hours or more. */
  level: number
}

export type Insight = {
  type: string
  title: string
  description: string
  value: string | null
}

export type AnalyticsSummary = {
  total_minutes: number
  study_minutes: number
  coding_minutes: number
  sessions: number
  days_active: number
  problems_solved: number
  /** Against the period before; null when there is nothing to compare with. */
  change_percentage: number | null
  current_streak: number
  longest_streak: number
  average_study_session_hours: number
  average_coding_session_hours: number
  most_productive_day: string | null
  most_studied_subject: string | null
}

export type InsightsResponse = {
  items: Insight[]
  summary: AnalyticsSummary
}
