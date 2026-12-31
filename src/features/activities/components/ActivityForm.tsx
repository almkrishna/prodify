import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { sessionWindow, toIsoDate } from '../../../shared/lib/format'
import type { Activity, ActivityDraft, ActivityPayload } from '../types/activity'

const activitySchema = z.object({
  activity_type: z.enum(['Study', 'Coding']),
  activity_name: z.string().trim().min(2, 'Activity name must contain at least 2 characters.'),
  subject: z.string().trim().max(100).optional(),
  topic: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(5000).optional(),
  takeaway: z.string().trim().max(500, 'Keep the takeaway under 500 characters.').optional(),
  activity_date: z.string().min(1, 'Date is required.'),
  start_time: z.string().min(1, 'Start time is required.'),
  end_time: z.string().min(1, 'End time is required.'),
  difficulty: z.string().optional(),
  focus_rating: z.string().optional(),
})

type ActivityFormInput = z.infer<typeof activitySchema>

type ActivityFormProps = {
  activity?: Activity | null
  draft?: ActivityDraft | null
  error: string | null
  isSubmitting: boolean
  onCancel: () => void
  onSubmit: (payload: ActivityPayload) => Promise<void>
}

function toOptionalText(value: string | undefined) {
  const normalized = value?.trim() ?? ''
  return normalized ? normalized : null
}

function toOptionalRating(value: string | undefined) {
  return value ? Number(value) : null
}

function defaultTimes() {
  const now = new Date()
  const window = sessionWindow(new Date(now.getTime() - 60 * 60_000), now)
  return { date: window.activity_date, start: window.start_time, end: window.end_time }
}

export function ActivityForm({
  activity,
  draft,
  error,
  isSubmitting,
  onCancel,
  onSubmit,
}: ActivityFormProps) {
  const times = defaultTimes()
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ActivityFormInput>({
    resolver: zodResolver(activitySchema),
    defaultValues: {
      activity_type: activity?.activity_type ?? draft?.activity_type ?? 'Study',
      activity_name: activity?.activity_name ?? draft?.activity_name ?? '',
      subject: activity?.subject ?? draft?.subject ?? '',
      topic: activity?.topic ?? draft?.topic ?? '',
      notes: activity?.notes ?? draft?.notes ?? '',
      takeaway: activity?.takeaway ?? draft?.takeaway ?? '',
      activity_date: activity?.activity_date ?? draft?.activity_date ?? times.date,
      start_time: activity?.start_time?.slice(0, 5) ?? draft?.start_time ?? times.start,
      end_time: activity?.end_time?.slice(0, 5) ?? draft?.end_time ?? times.end,
      difficulty: activity?.difficulty ? String(activity.difficulty) : '',
      focus_rating: activity?.focus_rating ? String(activity.focus_rating) : '',
    },
  })
  const takeawayLength = watch('takeaway')?.length ?? 0

  async function processSubmit(data: ActivityFormInput) {
    await onSubmit({
      activity_type: data.activity_type,
      activity_name: data.activity_name.trim(),
      subject: toOptionalText(data.subject),
      topic: toOptionalText(data.topic),
      notes: toOptionalText(data.notes),
      takeaway: toOptionalText(data.takeaway),
      activity_date: data.activity_date,
      start_time: data.start_time,
      end_time: data.end_time,
      difficulty: toOptionalRating(data.difficulty),
      focus_rating: toOptionalRating(data.focus_rating),
      external_ref: activity ? undefined : (draft?.external_ref ?? undefined),
    })
  }

  return (
    <form className="form" onSubmit={handleSubmit(processSubmit)} noValidate>
      <div className="form-grid">
        <label>
          Type
          <select {...register('activity_type')}>
            <option value="Study">Study</option>
            <option value="Coding">Coding</option>
          </select>
        </label>

        <label>
          Activity name
          <input {...register('activity_name')} type="text" placeholder="SQL practice" />
          {errors.activity_name ? (
            <span className="inline-error">{errors.activity_name.message}</span>
          ) : null}
        </label>
      </div>

      <div className="form-grid form-grid-3">
        <label>
          Date
          <input {...register('activity_date')} type="date" max={toIsoDate(new Date())} />
          {errors.activity_date ? (
            <span className="inline-error">{errors.activity_date.message}</span>
          ) : null}
        </label>

        <label>
          Start time
          <input {...register('start_time')} type="time" />
          {errors.start_time ? (
            <span className="inline-error">{errors.start_time.message}</span>
          ) : null}
        </label>

        <label>
          End time
          <input {...register('end_time')} type="time" />
          {errors.end_time ? <span className="inline-error">{errors.end_time.message}</span> : null}
        </label>
      </div>

      <div className="form-grid">
        <label>
          Subject <span className="field-hint">optional</span>
          <input {...register('subject')} type="text" placeholder="SQL" />
        </label>

        <label>
          Topic <span className="field-hint">optional</span>
          <input {...register('topic')} type="text" placeholder="Window functions" />
        </label>
      </div>

      <label className="takeaway-box">
        What did you learn?{' '}
        <span className="field-hint">one line, Prodify will quiz you later</span>
        <input
          {...register('takeaway')}
          type="text"
          maxLength={500}
          placeholder="e.g. RANK leaves gaps, DENSE_RANK does not"
        />
        <span className="counter">{takeawayLength}/500</span>
        {errors.takeaway ? <span className="inline-error">{errors.takeaway.message}</span> : null}
      </label>

      <div className="form-grid">
        <label>
          Difficulty <span className="field-hint">optional</span>
          <select {...register('difficulty')}>
            <option value="">Not rated</option>
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating} / 5
              </option>
            ))}
          </select>
        </label>

        <label>
          Focus <span className="field-hint">optional</span>
          <select {...register('focus_rating')}>
            <option value="">Not rated</option>
            {[1, 2, 3, 4, 5].map((rating) => (
              <option key={rating} value={rating}>
                {rating} / 5
              </option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Notes <span className="field-hint">optional</span>
        <textarea
          {...register('notes')}
          placeholder="Anything worth remembering about this session"
          rows={3}
        />
      </label>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="form-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : activity ? 'Update activity' : 'Save activity'}
        </button>
      </div>
    </form>
  )
}
