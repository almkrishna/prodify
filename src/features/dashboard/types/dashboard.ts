import type { Activity } from '../../activities/types/activity'

export type TodaySummary = {
  study_hours: number
  coding_hours: number
  total_learning_hours: number
  problems_solved: number
  sessions: number
}

export type StreakSummary = {
  current: number
  longest: number
}

export type ConsistencyStatus = 'achieved' | 'on_track' | 'at_risk' | 'missed'

export type ConsistencySummary = {
  week_start: string
  week_end: string
  target_days: number
  days_active: number
  days_remaining: number
  status: ConsistencyStatus
  weeks_streak: number
  active_weekdays: number[]
}

export type GoalProgressSummary = {
  completed: number
  active_goals: number
}

export type MiniChartPoint = {
  activity_date: string
  study_hours: number
  coding_hours: number
}

export type DashboardData = {
  /** Today in the account's time zone; the browser may be on another date. */
  local_date: string
  today: TodaySummary
  streak: StreakSummary
  consistency: ConsistencySummary
  goal_progress: GoalProgressSummary | null
  recent_activities: Activity[]
  mini_chart: MiniChartPoint[]
  due_reviews: number
  has_activity_data: boolean
}
