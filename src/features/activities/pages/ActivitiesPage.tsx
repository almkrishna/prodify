import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { getErrorMessage } from '../../../core/api/unwrap'
import { activityDependentKeys, queryKeys } from '../../../core/constants/queryKeys'
import { Banner } from '../../../shared/components/Banner'
import { EmptyState } from '../../../shared/components/EmptyState'
import { PageHeader } from '../../../shared/components/PageHeader'
import { QueryError } from '../../../shared/components/QueryError'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import { useToast } from '../../../shared/components/toastContext'
import { useInvalidate } from '../../../shared/hooks/useInvalidate'
import { pluralize } from '../../../shared/lib/format'
import { useAuth } from '../../auth/context/useAuth'
import { useTimer } from '../../timer/useTimer'
import { ActivityFilterBar } from '../components/ActivityFilterBar'
import { ActivityForm, type ActivityFormResult } from '../components/ActivityForm'
import { GitHubSuggestions } from '../components/GitHubSuggestions'
import { QuickLogForm } from '../components/QuickLogForm'
import { SessionTimer } from '../components/SessionTimer'
import { Timeline } from '../components/Timeline'
import { useActivityFilters } from '../hooks/useActivityFilters'
import { activityService } from '../services/activityService'
import type { Activity, ActivityDraft, ActivityPayload } from '../types/activity'

type OpenForm =
  | { type: 'create'; key: string; draft: ActivityDraft | null }
  | { type: 'edit'; key: string; activity: Activity }

type SaveInput = ActivityFormResult & { form: OpenForm; isFromTimer: boolean }

/** Saves the session, then its coding details. Reports instead of failing halfway. */
async function saveActivity({ form, payload, coding }: SaveInput) {
  const existing = form.type === 'edit' ? form.activity : null
  const saved = existing
    ? await activityService.update(existing.id, payload)
    : await activityService.create(payload)

  let detailsError: unknown = null
  if (coding) {
    try {
      await (saved.coding_details
        ? activityService.updateCodingDetails(saved.id, coding)
        : activityService.createCodingDetails(saved.id, coding))
    } catch (error) {
      detailsError = error // the session exists now; saving again would duplicate it
    }
  }
  return { detailsError }
}

export function ActivitiesPage() {
  const { user } = useAuth()
  const showToast = useToast()
  const invalidate = useInvalidate(activityDependentKeys)
  const { filters, hasFilters, update: updateFilters, clear: clearFilters } = useActivityFilters()
  const { draft: timedSession, update: updateTimer } = useTimer()
  const [openForm, setOpenForm] = useState<OpenForm | null>(null)
  const formRef = useRef<HTMLElement | null>(null)

  // A stopped timer opens the form by itself, unless another form is still being filled in.
  const form: OpenForm | null =
    openForm ??
    (timedSession
      ? {
          type: 'create',
          key: `timer-${timedSession.activity_date}-${timedSession.end_time}`,
          draft: timedSession,
        }
      : null)
  const isFromTimer = form !== null && openForm === null

  const activitiesQuery = useQuery({
    queryKey: [...queryKeys.activities, 'list', filters],
    queryFn: () => activityService.list(filters),
    placeholderData: keepPreviousData,
  })
  const defaultsQuery = useQuery({
    queryKey: queryKeys.activityDefaults,
    queryFn: activityService.getDefaults,
    staleTime: 5 * 60_000,
  })

  const saveMutation = useMutation({
    mutationFn: saveActivity,
    onSuccess: async ({ detailsError }, input) => {
      if (input.isFromTimer) updateTimer({ draft: null })
      else setOpenForm(null)
      if (detailsError) {
        showToast(
          `Session saved, but its coding details were not: ${getErrorMessage(detailsError)}`,
          { tone: 'danger' },
        )
      } else {
        showToast(input.form.type === 'edit' ? 'Session updated.' : 'Session saved.')
      }
      await invalidate()
    },
  })

  const quickLogMutation = useMutation({
    mutationFn: (payload: ActivityPayload) => activityService.create(payload),
    onSuccess: async () => {
      showToast('Logged. Nice work.')
      await invalidate()
    },
  })

  const restoreMutation = useMutation({
    mutationFn: (activityId: number) => activityService.restore(activityId),
    onSuccess: invalidate,
    onError: (error) => showToast(getErrorMessage(error), { tone: 'danger' }),
  })

  const deleteMutation = useMutation({
    mutationFn: (activity: Activity) => activityService.remove(activity.id),
    onSuccess: async (_, activity) => {
      setOpenForm((current) =>
        current?.type === 'edit' && current.activity.id === activity.id ? null : current,
      )
      showToast(`Deleted "${activity.activity_name}".`, {
        action: { label: 'Undo', onClick: () => restoreMutation.mutate(activity.id) },
      })
      await invalidate()
    },
    onError: (error) => showToast(getErrorMessage(error), { tone: 'danger' }),
  })

  const formKey = form?.key
  useEffect(() => {
    if (formKey) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [formKey])

  // Deleting the last session of the last page would otherwise leave an empty page.
  const totalPages = activitiesQuery.data?.total_pages ?? 0
  const page = filters.page ?? 1
  const isPastTheEnd = totalPages > 0 && page > totalPages && !activitiesQuery.isPlaceholderData
  useEffect(() => {
    if (isPastTheEnd) updateFilters({ page: totalPages })
  })

  function open(next: OpenForm) {
    saveMutation.reset()
    setOpenForm(next)
  }

  function openDraft(draft: ActivityDraft | null) {
    open({ type: 'create', key: `draft-${Date.now()}`, draft })
  }

  function cancelForm() {
    saveMutation.reset()
    if (!isFromTimer) {
      setOpenForm(null)
      return
    }
    updateTimer({ draft: null })
    showToast('Timed session discarded.', {
      action: { label: 'Undo', onClick: () => updateTimer({ draft: timedSession }) },
    })
  }

  const activities = activitiesQuery.data?.items ?? []
  const total = activitiesQuery.data?.total ?? 0

  return (
    <>
      <PageHeader
        documentTitle="Activities"
        eyebrow="Track"
        title="Log your work"
        subtitle="Everything else in Prodify is worked out from these sessions."
        actions={
          <button type="button" className="btn-secondary" onClick={() => openDraft(null)}>
            <Plus size={16} aria-hidden="true" />
            Log manually
          </button>
        }
      />

      <SessionTimer defaults={defaultsQuery.data ?? []} />

      {timedSession && openForm ? (
        <Banner
          title="Your timed session is waiting"
          description="It opens as soon as you save or close this form."
        />
      ) : null}

      <section
        className="panel"
        aria-label={form ? 'Session form' : undefined}
        ref={formRef}
        style={{ scrollMarginTop: 84 }}
      >
        {form ? (
          <>
            <SectionHeading
              title={form.type === 'edit' ? 'Edit session' : 'Save session'}
              description={
                isFromTimer
                  ? 'Check the times, add what you learned, and save.'
                  : 'The duration follows from the start and end time.'
              }
            />
            <ActivityForm
              key={form.key}
              activity={form.type === 'edit' ? form.activity : null}
              draft={form.type === 'create' ? form.draft : null}
              error={
                saveMutation.isError
                  ? getErrorMessage(saveMutation.error, 'Unable to save this session.')
                  : null
              }
              isSubmitting={saveMutation.isPending}
              onCancel={cancelForm}
              onSubmit={(result) => saveMutation.mutate({ ...result, form, isFromTimer })}
            />
          </>
        ) : (
          <QuickLogForm
            defaults={defaultsQuery.data ?? []}
            isSubmitting={quickLogMutation.isPending}
            error={
              quickLogMutation.isError
                ? getErrorMessage(quickLogMutation.error, 'Unable to log this session.')
                : null
            }
            onSubmit={(payload) =>
              quickLogMutation.mutateAsync(payload).then(
                () => true,
                () => false,
              )
            }
            onOpenFullForm={() => openDraft(null)}
          />
        )}
      </section>

      <GitHubSuggestions githubUsername={user?.github_username ?? null} onLog={openDraft} />

      <section className="panel">
        <SectionHeading
          title="Timeline"
          description={
            activitiesQuery.data
              ? `${pluralize(total, 'session')}${hasFilters ? ' match your filters' : ''}`
              : 'Loading sessions'
          }
        />

        <ActivityFilterBar
          filters={filters}
          hasFilters={hasFilters}
          onChange={updateFilters}
          onClear={clearFilters}
        />

        {activitiesQuery.isLoading ? <div className="skeleton" style={{ height: 240 }} /> : null}

        {activitiesQuery.isError ? (
          <QueryError
            title="Unable to load your sessions"
            error={activitiesQuery.error}
            onRetry={activitiesQuery.refetch}
          />
        ) : null}

        {activitiesQuery.isSuccess && total === 0 ? (
          hasFilters ? (
            <EmptyState
              title="No sessions match"
              description="Try a shorter search or fewer filters."
              action={
                <button type="button" className="btn-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              title="No sessions yet"
              description="Start the timer above or use quick log. Your timeline builds from here."
            />
          )
        ) : null}

        <div
          className={`timeline ${activitiesQuery.isPlaceholderData ? 'is-stale' : ''}`.trim()}
          aria-busy={activitiesQuery.isPlaceholderData}
        >
          <Timeline
            activities={activities}
            isDeleting={deleteMutation.isPending}
            onEdit={(activity) => open({ type: 'edit', key: `edit-${activity.id}`, activity })}
            onDelete={(activity) => deleteMutation.mutate(activity)}
          />
        </div>

        {totalPages > 1 ? (
          <nav className="pagination" aria-label="Timeline pages">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="chip-row">
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => updateFilters({ page: page - 1 })}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => updateFilters({ page: page + 1 })}
              >
                Next
              </button>
            </div>
          </nav>
        ) : null}
      </section>
    </>
  )
}
