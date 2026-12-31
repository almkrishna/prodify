import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { Suggestions } from '../../../shared/components/Suggestions'
import {
  formatDuration,
  minutesBetween,
  sessionWindow,
  toIsoDate,
} from '../../../shared/lib/format'
import { emptyToNull } from '../../../shared/lib/text'
import { useVocabulary } from '../hooks/useVocabulary'
import type {
  Activity,
  ActivityDraft,
  ActivityPayload,
  CodingDetailsPayload,
} from '../types/activity'

const RATINGS = [1, 2, 3, 4, 5]

const activitySchema = z
  .object({
    activity_type: z.enum(['Study', 'Coding']),
    activity_name: z
      .string()
      .trim()
      .min(2, 'Activity name must contain at least 2 characters.')
      .max(255),
    subject: z.string().max(100),
    topic: z.string().max(255),
    notes: z.string().max(5000, 'Keep the notes under 5000 characters.'),
    takeaway: z.string().max(500, 'Keep the takeaway under 500 characters.'),
    activity_date: z.string().min(1, 'Date is required.'),
    start_time: z.string().min(1, 'Start time is required.'),
    end_time: z.string().min(1, 'End time is required.'),
    difficulty: z.string(),
    focus_rating: z.string(),
    language: z.string().max(100),
    platform: z.string().max(100),
    problems_solved: z
      .number('Enter a number, 0 if none.')
      .int('Enter a whole number.')
      .min(0, 'Enter 0 or more.')
      .max(1000, 'Enter 1000 or fewer.'),
  })
  .refine((data) => !(minutesBetween(data.start_time, data.end_time) <= 0), {
    path: ['end_time'],
    message: 'End time must be after the start time.',
  })

type ActivityFormInput = z.infer<typeof activitySchema>

export type ActivityFormResult = {
  payload: ActivityPayload
  /** Null when there is nothing to store about the coding side of the session. */
  coding: CodingDetailsPayload | null
}

type ActivityFormProps = {
  activity?: Activity | null
  draft?: ActivityDraft | null
  error: string | null
  isSubmitting: boolean
  onCancel: () => void
  onSubmit: (result: ActivityFormResult) => void
}

function initialValues(activity?: Activity | null, draft?: ActivityDraft | null) {
  const now = new Date()
  const lastHour = sessionWindow(new Date(now.getTime() - 60 * 60_000), now)
  const source = activity ?? draft
  const coding = activity?.coding_details ?? draft?.coding

  return {
    activity_type: source?.activity_type ?? 'Study',
    activity_name: source?.activity_name ?? '',
    subject: source?.subject ?? '',
    topic: source?.topic ?? '',
    notes: source?.notes ?? '',
    takeaway: source?.takeaway ?? '',
    activity_date: source?.activity_date ?? lastHour.activity_date,
    start_time: (source?.start_time ?? lastHour.start_time).slice(0, 5),
    end_time: (source?.end_time ?? lastHour.end_time).slice(0, 5),
    difficulty: source?.difficulty ? String(source.difficulty) : '',
    focus_rating: source?.focus_rating ? String(source.focus_rating) : '',
    language: coding?.language ?? '',
    platform: coding?.platform ?? '',
    problems_solved: coding?.problems_solved ?? 0,
  } satisfies ActivityFormInput
}

function toCodingDetails(
  data: ActivityFormInput,
  existing: Partial<CodingDetailsPayload> | null | undefined,
): CodingDetailsPayload | null {
  if (data.activity_type !== 'Coding') return null
  const details = {
    project_name: existing?.project_name ?? null,
    problem_name: existing?.problem_name ?? null,
    repository_url: existing?.repository_url ?? null,
    language: emptyToNull(data.language),
    platform: emptyToNull(data.platform),
    problems_solved: data.problems_solved,
  }
  const isEmpty = Object.values(details).every((value) => !value)
  return isEmpty && !existing ? null : details
}

export function ActivityForm({
  activity,
  draft,
  error,
  isSubmitting,
  onCancel,
  onSubmit,
}: ActivityFormProps) {
  const vocabulary = useVocabulary()
  const [today] = useState(() => toIsoDate(new Date()))
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ActivityFormInput>({
    resolver: zodResolver(activitySchema),
    defaultValues: initialValues(activity, draft),
  })
  const [type, startTime, endTime, takeaway] = useWatch({
    control,
    name: ['activity_type', 'start_time', 'end_time', 'takeaway'],
  })
  const minutes = minutesBetween(startTime, endTime)

  function submit(data: ActivityFormInput) {
    onSubmit({
      payload: {
        activity_type: data.activity_type,
        activity_name: data.activity_name,
        subject: emptyToNull(data.subject),
        topic: emptyToNull(data.topic),
        notes: emptyToNull(data.notes),
        takeaway: emptyToNull(data.takeaway),
        activity_date: data.activity_date,
        start_time: data.start_time,
        end_time: data.end_time,
        difficulty: data.difficulty ? Number(data.difficulty) : null,
        focus_rating: data.focus_rating ? Number(data.focus_rating) : null,
        ...(activity ? {} : { external_ref: draft?.external_ref }),
      },
      coding: toCodingDetails(data, activity ? activity.coding_details : draft?.coding),
    })
  }

  return (
    <form className="form" onSubmit={handleSubmit(submit)} noValidate>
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
          <input
            {...register('activity_name')}
            type="text"
            maxLength={255}
            placeholder="SQL practice"
            aria-invalid={Boolean(errors.activity_name)}
          />
          {errors.activity_name ? (
            <span className="inline-error">{errors.activity_name.message}</span>
          ) : null}
        </label>
      </div>

      <div className="form-grid form-grid-3">
        <label>
          Date
          <input
            {...register('activity_date')}
            type="date"
            max={today}
            aria-invalid={Boolean(errors.activity_date)}
          />
          {errors.activity_date ? (
            <span className="inline-error">{errors.activity_date.message}</span>
          ) : null}
        </label>

        <label>
          Start time
          <input
            {...register('start_time')}
            type="time"
            aria-invalid={Boolean(errors.start_time)}
          />
          {errors.start_time ? (
            <span className="inline-error">{errors.start_time.message}</span>
          ) : null}
        </label>

        <label>
          End time
          <input {...register('end_time')} type="time" aria-invalid={Boolean(errors.end_time)} />
          {errors.end_time ? (
            <span className="inline-error">{errors.end_time.message}</span>
          ) : minutes > 0 ? (
            <span className="field-hint">{formatDuration(minutes)} in total</span>
          ) : null}
        </label>
      </div>

      <div className="form-grid">
        <label>
          Subject (optional)
          <input
            {...register('subject')}
            type="text"
            maxLength={100}
            list="form-subjects"
            placeholder="SQL"
          />
          <Suggestions id="form-subjects" values={vocabulary.subjects} />
        </label>

        <label>
          Topic (optional)
          <input
            {...register('topic')}
            type="text"
            maxLength={255}
            placeholder="Window functions"
          />
        </label>
      </div>

      {type === 'Coding' ? (
        <div className="form-grid form-grid-3">
          <label>
            Language (optional)
            <input
              {...register('language')}
              type="text"
              maxLength={100}
              list="form-languages"
              placeholder="Python"
            />
            <Suggestions id="form-languages" values={vocabulary.languages} />
          </label>
          <label>
            Platform (optional)
            <input
              {...register('platform')}
              type="text"
              maxLength={100}
              list="form-platforms"
              placeholder="LeetCode"
            />
            <Suggestions id="form-platforms" values={vocabulary.platforms} />
          </label>
          <label>
            Problems solved
            <input
              {...register('problems_solved', { valueAsNumber: true })}
              type="number"
              min="0"
              max="1000"
              aria-invalid={Boolean(errors.problems_solved)}
            />
            {errors.problems_solved ? (
              <span className="inline-error">{errors.problems_solved.message}</span>
            ) : null}
          </label>
        </div>
      ) : null}

      <label>
        What did you learn?
        <span className="field-hint">
          One line. Prodify asks you about it after 3, 7 and 30 days. {takeaway.length}/500
        </span>
        <input
          {...register('takeaway')}
          type="text"
          maxLength={500}
          placeholder="e.g. RANK leaves gaps, DENSE_RANK does not"
        />
      </label>

      <div className="form-grid keep-2">
        <label>
          Difficulty (optional)
          <select {...register('difficulty')}>
            <option value="">Not rated</option>
            {RATINGS.map((rating) => (
              <option key={rating} value={rating}>
                {rating} of 5
              </option>
            ))}
          </select>
        </label>

        <label>
          Focus (optional)
          <select {...register('focus_rating')}>
            <option value="">Not rated</option>
            {RATINGS.map((rating) => (
              <option key={rating} value={rating}>
                {rating} of 5
              </option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Notes (optional)
        <textarea
          {...register('notes')}
          maxLength={5000}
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
          {isSubmitting ? 'Saving…' : activity ? 'Update activity' : 'Save activity'}
        </button>
      </div>
    </form>
  )
}
