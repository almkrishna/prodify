import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, CheckCircle2, Edit2, Plus, Target, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { MetricCard } from '../../../shared/components/MetricCard'
import { PageHeader } from '../../../shared/components/PageHeader'
import { GoalForm } from '../components/GoalForm'
import { goalService } from '../services/goalService'
import type { Goal, GoalPayload, GoalStatus } from '../types/goal'

type FormMode = {
  type: 'create' | 'edit'
  goal: Goal | null
} | null

function formatGoalValue(value: number, goalType: Goal['goal_type']) {
  if (goalType === 'Hours') {
    return `${value.toFixed(value % 1 === 0 ? 0 : 1)}h`
  }

  return String(value)
}

export function GoalsPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<GoalStatus | ''>('')
  const [formMode, setFormMode] = useState<FormMode>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const goalsQuery = useQuery({
    queryKey: [...queryKeys.goals, statusFilter],
    queryFn: () => goalService.list(statusFilter),
  })

  async function invalidate() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.goals }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics }),
    ])
  }

  const saveGoalMutation = useMutation({
    mutationFn: (payload: GoalPayload) =>
      formMode?.type === 'edit' && formMode.goal
        ? goalService.update(formMode.goal.id, payload)
        : goalService.create(payload),
    onSuccess: async () => {
      setFormMode(null)
      setFormError(null)
      await invalidate()
    },
    onError: (error) => setFormError(getErrorMessage(error, 'Unable to save this goal.')),
  })

  const deleteGoalMutation = useMutation({
    mutationFn: (goalId: number) => goalService.remove(goalId),
    onSuccess: invalidate,
  })

  const goals = goalsQuery.data?.items ?? []

  return (
    <>
      <PageHeader
        eyebrow="Goals"
        title="Long-term targets"
        subtitle="Progress is calculated from your logged sessions. Pick targets measured in hours, problems or sessions."
        actions={
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setFormError(null)
              setFormMode({ type: 'create', goal: null })
            }}
          >
            <Plus size={16} />
            New goal
          </button>
        }
      />

      <section className="grid grid-metrics">
        <MetricCard
          icon={<Target size={18} />}
          label="Active"
          value={String(goalsQuery.data?.active_count ?? 0)}
        />
        <MetricCard
          icon={<CheckCircle2 size={18} />}
          label="Completed"
          value={String(goalsQuery.data?.completed_count ?? 0)}
          tone="success"
        />
        <MetricCard
          icon={<Archive size={18} />}
          label="Archived"
          value={String(goalsQuery.data?.archived_count ?? 0)}
        />
        <MetricCard
          icon={<TriangleAlert size={18} />}
          label="Overdue"
          value={String(goalsQuery.data?.overdue_count ?? 0)}
          tone="warning"
        />
      </section>

      {formMode ? (
        <section className="panel" aria-label="Goal form">
          <div className="section-heading">
            <div>
              <h2>{formMode.type === 'edit' ? 'Edit goal' : 'Create goal'}</h2>
              <p>Progress updates automatically as sessions are logged.</p>
            </div>
          </div>
          <GoalForm
            key={formMode.goal?.id ?? 'new'}
            goal={formMode.goal}
            error={formError}
            isSubmitting={saveGoalMutation.isPending}
            onCancel={() => {
              setFormMode(null)
              setFormError(null)
            }}
            onSubmit={async (payload) => {
              await saveGoalMutation.mutateAsync(payload)
            }}
          />
        </section>
      ) : null}

      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>Goal list</h2>
            <p>{goalsQuery.data ? `${goals.length} shown` : 'Loading goals'}</p>
          </div>
          <div className="chip-row" role="radiogroup" aria-label="Status filter">
            {(['', 'Active', 'Completed', 'Archived'] as (GoalStatus | '')[]).map((status) => (
              <button
                key={status || 'all'}
                type="button"
                role="radio"
                aria-checked={statusFilter === status}
                className={`chip ${statusFilter === status ? 'active' : ''}`.trim()}
                onClick={() => setStatusFilter(status)}
              >
                {status || 'All'}
              </button>
            ))}
          </div>
        </div>

        {goalsQuery.isLoading ? <div className="skeleton" style={{ height: 120 }} /> : null}
        {goalsQuery.isError ? <EmptyState description={getErrorMessage(goalsQuery.error)} /> : null}

        {!goalsQuery.isLoading && !goalsQuery.isError && goals.length === 0 ? (
          <EmptyState
            title="No goals yet"
            description="Create a goal to track hours, solved problems, or logged sessions."
          />
        ) : null}

        <div className="goal-list">
          {goals.map((goal) => (
            <article className="goal-card" key={goal.id}>
              <div className="goal-card-header">
                <div>
                  <span className={goal.is_overdue ? 'goal-status overdue' : 'goal-status'}>
                    {goal.is_overdue ? 'Overdue' : goal.status}
                  </span>
                  <h3>{goal.title}</h3>
                  {goal.description ? <p>{goal.description}</p> : null}
                </div>
                <div className="timeline-actions">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Edit ${goal.title}`}
                    onClick={() => {
                      setFormError(null)
                      setFormMode({ type: 'edit', goal })
                    }}
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-button danger"
                    aria-label={`Delete ${goal.title}`}
                    disabled={deleteGoalMutation.isPending}
                    onClick={() => {
                      if (window.confirm(`Delete goal "${goal.title}"?`)) {
                        deleteGoalMutation.mutate(goal.id)
                      }
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="goal-progress-row">
                <div>
                  <strong>{Math.round(goal.completion_percentage)}%</strong>
                  <span>complete</span>
                </div>
                <progress
                  value={goal.completion_percentage}
                  max={100}
                  aria-label={`${goal.title} progress`}
                />
              </div>

              <dl className="activity-meta">
                <div>
                  <dt>Type</dt>
                  <dd>{goal.goal_type}</dd>
                </div>
                <div>
                  <dt>Progress</dt>
                  <dd>
                    {formatGoalValue(goal.progress_value, goal.goal_type)} /{' '}
                    {formatGoalValue(goal.target_value, goal.goal_type)}
                  </dd>
                </div>
                <div>
                  <dt>Remaining</dt>
                  <dd>{formatGoalValue(goal.remaining_value, goal.goal_type)}</dd>
                </div>
                {goal.deadline ? (
                  <div>
                    <dt>Deadline</dt>
                    <dd>{goal.deadline}</dd>
                  </div>
                ) : null}
              </dl>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
