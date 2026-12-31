export type GoalType = 'Hours' | 'Problems' | 'Sessions'

export type GoalStatus = 'Active' | 'Completed' | 'Archived'

export type Goal = {
  id: number
  user_id: number
  title: string
  description: string | null
  goal_type: GoalType
  target_value: number
  progress_value: number
  completion_percentage: number
  remaining_value: number
  deadline: string | null
  status: GoalStatus
  is_overdue: boolean
  created_at: string
  updated_at: string
}

export type GoalPayload = {
  title: string
  description?: string | null
  goal_type: GoalType
  target_value: number
  deadline?: string | null
  status: GoalStatus
}

export type GoalFormInput = {
  title: string
  description: string
  goal_type: GoalType
  target_value: string
  deadline: string | undefined
  status: GoalStatus
}

export type GoalList = {
  items: Goal[]
  active_count: number
  completed_count: number
  archived_count: number
  overdue_count: number
}
