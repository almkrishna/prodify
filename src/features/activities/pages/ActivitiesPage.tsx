import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit2, Lightbulb, Plus, Search, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { getErrorMessage } from '../../../core/api/unwrap'
import { activityDependentKeys, queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { PageHeader } from '../../../shared/components/PageHeader'
import { formatDuration, formatTime, relativeDay } from '../../../shared/lib/format'
import { useAuth } from '../../auth/context/useAuth'
import { ActivityForm } from '../components/ActivityForm'
import { CodingDetailsCard } from '../components/CodingDetailsCard'
import { GitHubSuggestions } from '../components/GitHubSuggestions'
import { QuickLogForm } from '../components/QuickLogForm'
import { SessionTimer } from '../components/SessionTimer'
import { activityService } from '../services/activityService'
import type {
  Activity,
  ActivityDraft,
  ActivityFilters,
  ActivityPayload,
  ActivityType,
  CodingDetailsPayload,
} from '../types/activity'

type FormMode =
  { type: 'create'; draft: ActivityDraft | null } | { type: 'edit'; activity: Activity } | null

const PAGE_SIZE = 20

export function ActivitiesPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState<ActivityFilters>({ limit: PAGE_SIZE, page: 1 })
  const [formMode, setFormMode] = useState<FormMode>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [quickError, setQuickError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const formRef = useRef<HTMLElement | null>(null)

  const activitiesQuery = useQuery({
    queryKey: [...queryKeys.activities, filters],
    queryFn: () => activityService.list(filters),
  })

  const defaultsQuery = useQuery({
    queryKey: queryKeys.activityDefaults,
    queryFn: activityService.getDefaults,
    staleTime: 5 * 60_000,
  })

  async function invalidateAll() {
    await Promise.all(
      activityDependentKeys.map((key) => queryClient.invalidateQueries({ queryKey: key })),
    )
  }

  const saveMutation = useMutation({
    mutationFn: async ({
      payload,
      coding,
    }: {
      payload: ActivityPayload
      coding?: ActivityDraft['coding']
    }) => {
      if (formMode?.type === 'edit') {
        return activityService.update(formMode.activity.id, payload)
      }
      const created = await activityService.create(payload)
      if (coding && created.activity_type === 'Coding') {
        await activityService.createCodingDetails(created.id, {
          problems_solved: 0,
          ...coding,
        })
      }
      return created
    },
    onSuccess: async () => {
      setFormMode(null)
      setFormError(null)
      setNotice('Session saved.')
      await invalidateAll()
    },
    onError: (error) => {
      setFormError(getErrorMessage(error, 'Unable to save this activity.'))
    },
  })

  const quickLogMutation = useMutation({
    mutationFn: (payload: ActivityPayload) => activityService.create(payload),
    onSuccess: async () => {
      setQuickError(null)
      setNotice('Logged. Nice work.')
      await invalidateAll()
    },
    onError: (error) => setQuickError(getErrorMessage(error, 'Unable to log this session.')),
  })

  const deleteMutation = useMutation({
    mutationFn: (activityId: number) => activityService.remove(activityId),
    onSuccess: invalidateAll,
  })

  const saveCodingDetailsMutation = useMutation({
    mutationFn: ({ activity, payload }: { activity: Activity; payload: CodingDetailsPayload }) =>
      activity.coding_details
        ? activityService.updateCodingDetails(activity.id, payload)
        : activityService.createCodingDetails(activity.id, payload),
    onSuccess: invalidateAll,
  })

  const deleteCodingDetailsMutation = useMutation({
    mutationFn: (activityId: number) => activityService.removeCodingDetails(activityId),
    onSuccess: invalidateAll,
  })

  useEffect(() => {
    if (!notice) return
    const id = window.setTimeout(() => setNotice(null), 3500)
    return () => window.clearTimeout(id)
  }, [notice])

  useEffect(() => {
    if (formMode && formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [formMode])

  const activities = activitiesQuery.data?.items ?? []
  const totalPages = activitiesQuery.data?.total_pages ?? 0
  const page = filters.page ?? 1

  function updateFilter(nextFilters: Partial<ActivityFilters>) {
    setFilters((current) => ({ ...current, ...nextFilters, page: 1 }))
  }

  function openDraft(draft: ActivityDraft | null) {
    setFormError(null)
    setFormMode({ type: 'create', draft })
  }

  return (
    <>
      <PageHeader
        eyebrow="Track"
        title="Today's workspace"
        subtitle="Log what you actually did. Everything else in Prodify is generated from these records."
        actions={
          <button type="button" className="btn-secondary" onClick={() => openDraft(null)}>
            <Plus size={16} />
            Log manually
          </button>
        }
      />

      {notice ? (
        <div className="banner" role="status">
          <strong>{notice}</strong>
        </div>
      ) : null}

      <SessionTimer defaults={defaultsQuery.data ?? []} onFinish={(draft) => openDraft(draft)} />

      {formMode ? (
        <section className="panel" aria-label="Activity form" ref={formRef}>
          <div className="section-heading">
            <div>
              <h2>{formMode.type === 'edit' ? 'Edit activity' : 'Save session'}</h2>
              <p>Duration is calculated from start and end time.</p>
            </div>
          </div>
          <ActivityForm
            key={formMode.type === 'edit' ? `edit-${formMode.activity.id}` : 'create'}
            activity={formMode.type === 'edit' ? formMode.activity : null}
            draft={formMode.type === 'create' ? formMode.draft : null}
            error={formError}
            isSubmitting={saveMutation.isPending}
            onCancel={() => {
              setFormMode(null)
              setFormError(null)
            }}
            onSubmit={async (payload) => {
              await saveMutation.mutateAsync({
                payload,
                coding: formMode.type === 'create' ? formMode.draft?.coding : undefined,
              })
            }}
          />
        </section>
      ) : (
        <section className="panel">
          <QuickLogForm
            defaults={defaultsQuery.data ?? []}
            isSubmitting={quickLogMutation.isPending}
            error={quickError}
            onSubmit={(payload) => quickLogMutation.mutateAsync(payload).then(() => undefined)}
            onOpenFullForm={() => openDraft(null)}
          />
        </section>
      )}

      <GitHubSuggestions githubUsername={user?.github_username ?? null} onLog={openDraft} />

      <section className="activity-toolbar" aria-label="Activity filters">
        <label>
          Type
          <select
            value={filters.type ?? ''}
            onChange={(event) => updateFilter({ type: event.target.value as ActivityType | '' })}
          >
            <option value="">All</option>
            <option value="Study">Study</option>
            <option value="Coding">Coding</option>
          </select>
        </label>

        <label>
          Date
          <input
            type="date"
            value={filters.date ?? ''}
            onChange={(event) => updateFilter({ date: event.target.value })}
          />
        </label>

        <label>
          Subject
          <input
            type="text"
            value={filters.subject ?? ''}
            placeholder="SQL"
            maxLength={100}
            onChange={(event) => updateFilter({ subject: event.target.value })}
          />
        </label>

        <label className="search-field">
          Search
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={filters.search ?? ''}
            placeholder="Name, topic, notes"
            maxLength={100}
            onChange={(event) => updateFilter({ search: event.target.value })}
          />
        </label>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>Timeline</h2>
            <p>
              {activitiesQuery.data
                ? `${activitiesQuery.data.total} ${activitiesQuery.data.total === 1 ? 'session' : 'sessions'}`
                : 'Loading sessions'}
            </p>
          </div>
        </div>

        {activitiesQuery.isLoading ? <div className="skeleton" style={{ height: 120 }} /> : null}

        {activitiesQuery.isError ? (
          <EmptyState description={getErrorMessage(activitiesQuery.error)} />
        ) : null}

        {!activitiesQuery.isLoading && !activitiesQuery.isError && activities.length === 0 ? (
          <EmptyState
            title="No sessions yet"
            description="Start the timer above or use quick log. Your timeline builds from here."
          />
        ) : null}

        <div className="timeline">
          {activities.map((activity) => (
            <article
              className={`timeline-item ${activity.activity_type.toLowerCase()}`}
              key={activity.id}
            >
              <div className="timeline-time">
                <strong>{formatTime(activity.start_time)}</strong>
                <span>{formatDuration(activity.duration_minutes)}</span>
                <span>{relativeDay(activity.activity_date)}</span>
              </div>

              <div className="timeline-content">
                <div className="timeline-title-row">
                  <div>
                    <span className={`activity-pill ${activity.activity_type.toLowerCase()}`}>
                      {activity.activity_type}
                      {activity.source !== 'manual' ? ` · ${activity.source}` : ''}
                    </span>
                    <h3>{activity.activity_name}</h3>
                  </div>
                  <div className="timeline-actions">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Edit ${activity.activity_name}`}
                      onClick={() => {
                        setFormError(null)
                        setFormMode({ type: 'edit', activity })
                      }}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button danger"
                      aria-label={`Delete ${activity.activity_name}`}
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete "${activity.activity_name}"? This cannot be undone.`,
                          )
                        ) {
                          deleteMutation.mutate(activity.id)
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <dl className="activity-meta">
                  <div>
                    <dt>Date</dt>
                    <dd>{activity.activity_date}</dd>
                  </div>
                  {activity.subject ? (
                    <div>
                      <dt>Subject</dt>
                      <dd>{activity.subject}</dd>
                    </div>
                  ) : null}
                  {activity.topic ? (
                    <div>
                      <dt>Topic</dt>
                      <dd>{activity.topic}</dd>
                    </div>
                  ) : null}
                  {activity.focus_rating ? (
                    <div>
                      <dt>Focus</dt>
                      <dd>{activity.focus_rating}/5</dd>
                    </div>
                  ) : null}
                  {activity.difficulty ? (
                    <div>
                      <dt>Difficulty</dt>
                      <dd>{activity.difficulty}/5</dd>
                    </div>
                  ) : null}
                </dl>

                {activity.takeaway ? (
                  <p className="takeaway">
                    <Lightbulb size={16} aria-hidden="true" />
                    {activity.takeaway}
                  </p>
                ) : null}

                {activity.notes ? <p className="activity-notes">{activity.notes}</p> : null}

                {activity.activity_type === 'Coding' ? (
                  <CodingDetailsCard
                    activity={activity}
                    isDeleting={deleteCodingDetailsMutation.isPending}
                    isSaving={saveCodingDetailsMutation.isPending}
                    onDelete={() => deleteCodingDetailsMutation.mutate(activity.id)}
                    onSave={async (payload) => {
                      await saveCodingDetailsMutation.mutateAsync({ activity, payload })
                    }}
                  />
                ) : null}
              </div>
            </article>
          ))}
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
                onClick={() => setFilters((current) => ({ ...current, page: page - 1 }))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setFilters((current) => ({ ...current, page: page + 1 }))}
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
