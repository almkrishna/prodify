import { describe, expect, it } from 'vitest'

import type { Goal } from '../types/goal'
import { describeDeadline, describePace, describeState, formatAmount } from './goalProgress'

function goal(changes: Partial<Goal>): Goal {
  return {
    id: 1,
    user_id: 1,
    title: 'SQL',
    description: null,
    goal_type: 'Hours',
    target_value: 40,
    subject: null,
    start_date: null,
    progress_value: 10,
    completion_percentage: 25,
    remaining_value: 30,
    deadline: '2026-03-01',
    status: 'Active',
    is_overdue: false,
    days_left: 20,
    required_per_week: 4,
    current_per_week: 5,
    created_at: '',
    updated_at: '',
    ...changes,
  }
}

describe('goal wording', () => {
  it('compares the recent pace with the pace needed', () => {
    expect(describeState(goal({})).label).toBe('On pace')
    expect(describeState(goal({ current_per_week: 3.9 })).label).toBe('Behind pace')
    expect(describePace(goal({}))).toBe('Needs 4h a week, you do 5h a week lately')
  })
  it('does not judge the pace without a deadline', () => {
    const open = goal({ deadline: null, days_left: null, required_per_week: null })
    expect(describeState(open).label).toBe('Active')
    expect(describeDeadline(open)).toBeNull()
    expect(describePace(open)).toBe('5h a week lately')
  })
  it('counts days', () => {
    expect(describeDeadline(goal({ days_left: 1 }))).toBe('1 day left')
    expect(describeDeadline(goal({ days_left: 0 }))).toBe('Due today')
    expect(describeDeadline(goal({ days_left: -2, is_overdue: true }))).toBe('2 days overdue')
  })
  it('stops talking about pace once a goal is done', () => {
    expect(describePace(goal({ status: 'Completed' }))).toBeNull()
    expect(describeState(goal({ status: 'Completed' })).tone).toBe('success')
  })
  it('uses singular and plural units', () => {
    expect(formatAmount(1, 'Problems')).toBe('1 problem')
    expect(formatAmount(12, 'Sessions')).toBe('12 sessions')
    expect(formatAmount(2.5, 'Hours')).toBe('2h 30m')
  })
})
