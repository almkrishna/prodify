import { formatHoursAsDuration, pluralize } from '../../../shared/lib/format'
import type { Goal, GoalType } from '../types/goal'

const UNITS: Record<GoalType, string> = {
  Hours: 'hour',
  Problems: 'problem',
  Sessions: 'session',
}

export function formatAmount(value: number, type: GoalType): string {
  if (type === 'Hours') return formatHoursAsDuration(value)
  return pluralize(Math.round(value * 10) / 10, UNITS[type])
}

export type GoalTone = 'success' | 'warning' | 'danger' | 'muted'

/** One short verdict per goal, so the list can be read at a glance. */
export function describeState(goal: Goal): { label: string; tone: GoalTone } {
  if (goal.status === 'Completed') return { label: 'Completed', tone: 'success' }
  if (goal.status === 'Archived') return { label: 'Archived', tone: 'muted' }
  if (goal.is_overdue) return { label: 'Overdue', tone: 'danger' }
  if (goal.required_per_week === null) return { label: 'Active', tone: 'muted' }
  return goal.current_per_week >= goal.required_per_week
    ? { label: 'On pace', tone: 'success' }
    : { label: 'Behind pace', tone: 'warning' }
}

export function describeDeadline(goal: Goal): string | null {
  const days = goal.days_left
  if (days === null || goal.status !== 'Active') return null
  if (days < 0) return `${pluralize(-days, 'day')} overdue`
  if (days === 0) return 'Due today'
  return `${pluralize(days, 'day')} left`
}

export function describePace(goal: Goal): string | null {
  if (goal.status !== 'Active') return null
  const current = `${formatAmount(goal.current_per_week, goal.goal_type)} a week lately`
  if (goal.required_per_week === null) return current
  const required = formatAmount(goal.required_per_week, goal.goal_type)
  return (goal.days_left ?? 0) < 7
    ? `${required} to go before the deadline`
    : `Needs ${required} a week, you do ${current}`
}
