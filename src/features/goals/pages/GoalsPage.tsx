import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import { ChipGroup } from '../../../shared/components/ChipGroup'
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog'
import { EmptyState } from '../../../shared/components/EmptyState'
import { PageHeader } from '../../../shared/components/PageHeader'
import { QueryError } from '../../../shared/components/QueryError'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import { useToast } from '../../../shared/components/toastContext'
import { useInvalidate } from '../../../shared/hooks/useInvalidate'
import { pluralize } from '../../../shared/lib/format'
import { GoalCard } from '../components/GoalCard'
import { GoalForm } from '../components/GoalForm'
import { goalService } from '../services/goalService'
import type { Goal, GoalPayload, GoalStatus } from '../types/goal'

type StatusFilter = GoalStatus | ''
type OpenForm = { goal: Goal | null }

const GOAL_KEYS = [queryKeys.goals, queryKeys.dashboard, queryKeys.analytics]

export function GoalsPage() {
  const showToast = useToast()
  const invalidate = useInvalidate(GOAL_KEYS)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('')
  const [openForm, setOpenForm] = useState<OpenForm | null>(null)
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null)
  const formRef = useRef<HTMLElement | null>(null)

  const goalsQuery = useQuery({
    queryKey: [...queryKeys.goals, statusFilter],
    queryFn: () => goalService.list(statusFilter),
    placeholderData: keepPreviousData,
  })

  const saveMutation = useMutation({
    mutationFn: ({ goal, payload }: { goal: Goal | null; payload: GoalPayload }) =>
      goal ? goalService.update(goal.id, payload) : goalService.create(payload),
    onSuccess: async (_, { goal }) => {
      setOpenForm(null)
      showToast(goal ? 'Goal updated.' : 'Goal created.')
      await invalidate()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (goal: Goal) => goalService.remove(goal.id),
    onSuccess: async (_, goal) => {
      setOpenForm((current) => (current?.goal?.id === goal.id ? null : current))
      showToast(`Deleted "${goal.title}".`)
      await invalidate()
    },
    onError: (error) => showToast(getErrorMessage(error), { tone: 'danger' }),
  })

  useEffect(() => {
    if (openForm) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [openForm])

  function open(goal: Goal | null) {
    saveMutation.reset()
    setOpenForm({ goal })
  }

  const data = goalsQuery.data
  const total = data ? data.active_count + data.completed_count + data.archived_count : 0
  const filterOptions: { value: StatusFilter; label: string }[] = [
    { value: '', label: `All ${total}` },
    { value: 'Active', label: `Active ${data?.active_count ?? 0}` },
    { value: 'Completed', label: `Completed ${data?.completed_count ?? 0}` },
    { value: 'Archived', label: `Archived ${data?.archived_count ?? 0}` },
  ]

  return (
    <>
      <PageHeader
        documentTitle="Goals"
        eyebrow="Goals"
        title="Long-term targets"
        subtitle="Progress follows from the sessions you log. Nothing to update by hand."
        actions={
          <button type="button" className="btn-primary" onClick={() => open(null)}>
            <Plus size={16} aria-hidden="true" />
            New goal
          </button>
        }
      />

      {openForm ? (
        <section
          className="panel"
          aria-label="Goal form"
          ref={formRef}
          style={{ scrollMarginTop: 84 }}
        >
          <SectionHeading title={openForm.goal ? 'Edit goal' : 'New goal'} />
          <GoalForm
            key={openForm.goal?.id ?? 'new'}
            goal={openForm.goal}
            error={
              saveMutation.isError
                ? getErrorMessage(saveMutation.error, 'Unable to save this goal.')
                : null
            }
            isSubmitting={saveMutation.isPending}
            onCancel={() => setOpenForm(null)}
            onSubmit={(payload) => saveMutation.mutate({ goal: openForm.goal, payload })}
          />
        </section>
      ) : null}

      <section className="panel">
        <SectionHeading
          title="Your goals"
          description={
            data?.overdue_count ? `${pluralize(data.overdue_count, 'goal')} overdue` : undefined
          }
          action={
            <ChipGroup
              label="Status filter"
              options={filterOptions}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          }
        />

        {goalsQuery.isLoading ? <div className="skeleton" style={{ height: 160 }} /> : null}
        {goalsQuery.isError ? (
          <QueryError
            title="Unable to load your goals"
            error={goalsQuery.error}
            onRetry={goalsQuery.refetch}
          />
        ) : null}

        {data && data.items.length === 0 ? (
          total === 0 ? (
            <EmptyState
              title="No goals yet"
              description="Pick something you want to put time into, such as 40 hours of SQL by June."
              action={
                <button type="button" className="btn-secondary" onClick={() => open(null)}>
                  Create a goal
                </button>
              }
            />
          ) : (
            <EmptyState description={`No ${statusFilter.toLowerCase()} goals.`} />
          )
        ) : null}

        <div className="item-list" aria-busy={goalsQuery.isPlaceholderData}>
          {data?.items.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onEdit={() => open(goal)}
              onDelete={() => setGoalToDelete(goal)}
            />
          ))}
        </div>
      </section>

      {goalToDelete ? (
        <ConfirmDialog
          title={`Delete "${goalToDelete.title}"?`}
          description="The goal is removed for good. Your logged sessions stay."
          confirmLabel="Delete goal"
          onCancel={() => setGoalToDelete(null)}
          onConfirm={() => {
            deleteMutation.mutate(goalToDelete)
            setGoalToDelete(null)
          }}
        />
      ) : null}
    </>
  )
}
