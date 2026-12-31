export type GoalType = 'Hours' | 'Problems' | 'Sessions'

export type GoalStatus = 'Active' | 'Completed' | 'Archived'

export type Goal = {
  id: number
  user_id: number
  title: string
  description: string | null
  goal_type: GoalType
  target_value: number
  /** Only sessions on this subject count; null counts every session. */
  subject: string | null
  /** Only sessions from this day on count; null counts everything ever logged. */
  start_date: string | null
  progress_value: number
  completion_percentage: number
  remaining_value: number
  deadline: string | null
  status: GoalStatus
  is_overdue: boolean
  days_left: number | null
  /** What it takes per week to finish by the deadline; null without one. */
  required_per_week: number | null
  /** Average per week over the last four weeks. */
  current_per_week: number
  created_at: string
  updated_at: string
}

export type GoalPayload = {
  title: string
  description?: string | null
  goal_type: GoalType
  target_value: number
  subject?: string | null
  start_date?: string | null
  deadline?: string | null
  /** Left out unless changed by hand, so a goal finished by logged work can reopen. */
  status?: GoalStatus
}

export type GoalList = {
  items: Goal[]
  active_count: number
  completed_count: number
  archived_count: number
  overdue_count: number
}
