import { Pencil, Trash2 } from 'lucide-react'

import { formatDateLabel, formatHoursAsDuration } from '../../../shared/lib/format'
import { describeDeadline, describePace, describeState, formatAmount } from '../lib/goalProgress'
import type { Goal } from '../types/goal'

type GoalCardProps = {
  goal: Goal
  onEdit: () => void
  onDelete: () => void
}

const LONG_DATE = { month: 'short', day: 'numeric', year: 'numeric' } as const

export function GoalCard({ goal, onEdit, onDelete }: GoalCardProps) {
  const state = describeState(goal)
  const progress =
    goal.goal_type === 'Hours' ? formatHoursAsDuration(goal.progress_value) : goal.progress_value
  const scope = [
    goal.subject ?? 'All subjects',
    goal.start_date ? `since ${formatDateLabel(goal.start_date, LONG_DATE)}` : null,
  ]
  const outlook = [describeDeadline(goal), describePace(goal)].filter(Boolean).join(' · ')

  return (
    <article className="item goal-card">
      <div className="goal-card-header">
        <div>
          <h3>{goal.title}</h3>
          <p>{scope.filter(Boolean).join(' · ')}</p>
        </div>
        <div className="timeline-actions">
          <span className={`pill ${state.tone}`}>{state.label}</span>
          <button
            type="button"
            className="icon-button"
            aria-label={`Edit ${goal.title}`}
            onClick={onEdit}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-button danger"
            aria-label={`Delete ${goal.title}`}
            onClick={onDelete}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="goal-progress">
        <div>
          <strong>
            {progress} <span>of {formatAmount(goal.target_value, goal.goal_type)}</span>
          </strong>
          <span>{Math.floor(goal.completion_percentage)}%</span>
        </div>
        <progress
          value={goal.completion_percentage}
          max={100}
          aria-label={`${goal.title} progress`}
        />
      </div>

      {outlook ? <p>{outlook}</p> : null}
      {goal.description ? <p className="goal-description">{goal.description}</p> : null}
    </article>
  )
}
