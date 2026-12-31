import type { ConsistencyStatus } from '../../dashboard/types/dashboard'

export type PeriodStats = {
  start_date: string
  end_date: string
  total_hours: number
  study_hours: number
  coding_hours: number
  sessions: number
  days_active: number
  problems_solved: number
  average_focus: number | null
  top_subject: string | null
  takeaways_written: number
}

export type Suggestion = {
  kind: string
  title: string
  description: string
  action_label: string | null
  action_path: string | null
}

export type TakeawayItem = {
  activity_id: number
  activity_date: string
  activity_name: string
  subject: string | null
  takeaway: string
}

export type WeeklyReview = {
  generated_for: string
  current: PeriodStats
  previous: PeriodStats
  /** Last week up to the same weekday, which is the fair comparison mid-week. */
  previous_to_date: PeriodStats
  consistency_status: ConsistencyStatus
  target_days: number
  weeks_streak: number
  best_start_hour: number | null
  suggestions: Suggestion[]
  takeaways: TakeawayItem[]
}

export type ReviewStage = 3 | 7 | 30

export type ReviewPrompt = {
  activity_id: number
  activity_name: string
  subject: string | null
  topic: string | null
  takeaway: string
  activity_date: string
  stage_days: ReviewStage
  due_date: string
}

export type ReviewPrompts = {
  items: ReviewPrompt[]
  total_due: number
  /** When the next check comes up; null when none is planned. */
  next_due_date: string | null
}

export type RecordReviewPayload = {
  activity_id: number
  stage_days: ReviewStage
  recall_rating: 1 | 2 | 3
}
