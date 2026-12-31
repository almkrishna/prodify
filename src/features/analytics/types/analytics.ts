export type AnalyticsRange = '7d' | '30d' | '90d' | 'year' | 'all'

export type StudyAnalyticsPoint = {
  activity_date: string
  study_hours: number
  total_minutes: number
}

export type CodingAnalyticsPoint = {
  activity_date: string
  coding_hours: number
  problems_solved: number
}

export type ComparisonAnalyticsPoint = {
  activity_date: string
  study_hours: number
  coding_hours: number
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
  level: number
}

export type Insight = {
  type: string
  title: string
  description: string
  value: string | null
}

export type AnalyticsSummary = {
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

export type AnalyticsData = {
  study: StudyAnalyticsPoint[]
  coding: CodingAnalyticsPoint[]
  comparison: ComparisonAnalyticsPoint[]
  subjects: SubjectDistributionItem[]
  languages: LanguageDistributionItem[]
  heatmap: HeatmapPoint[]
  insights: Insight[]
}
