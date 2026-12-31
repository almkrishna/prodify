import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { Suggestions } from '../../../shared/components/Suggestions'
import { emptyToNull } from '../../../shared/lib/text'
import { useVocabulary } from '../../activities/hooks/useVocabulary'
import type { Goal, GoalPayload } from '../types/goal'

const goalSchema = z
  .object({
    title: z.string().trim().min(2, 'Title must contain at least 2 characters.').max(255),
    description: z.string().max(5000),
    goal_type: z.enum(['Hours', 'Problems', 'Sessions']),
    target_value: z
      .number('Enter a number.')
      .int('Enter a whole number.')
      .min(1, 'Enter 1 or more.')
      .max(100000, 'Enter 100000 or fewer.'),
    subject: z.string().max(100),
    start_date: z.string(),
    deadline: z.string(),
    status: z.enum(['Active', 'Completed', 'Archived']),
  })
  .refine((data) => !data.start_date || !data.deadline || data.start_date <= data.deadline, {
    path: ['deadline'],
    message: 'The deadline must be after the start date.',
  })

type GoalFormInput = z.infer<typeof goalSchema>

type GoalFormProps = {
  goal: Goal | null
  error: string | null
  isSubmitting: boolean
  onCancel: () => void
  onSubmit: (payload: GoalPayload) => void
}

export function GoalForm({ goal, error, isSubmitting, onCancel, onSubmit }: GoalFormProps) {
  const { subjects } = useVocabulary()
  const {
    register,
    handleSubmit,
    formState: { errors, dirtyFields },
  } = useForm<GoalFormInput>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: goal?.title ?? '',
      description: goal?.description ?? '',
      goal_type: goal?.goal_type ?? 'Hours',
      target_value: goal?.target_value ?? 10,
      subject: goal?.subject ?? '',
      start_date: goal?.start_date ?? '',
      deadline: goal?.deadline ?? '',
      status: goal?.status ?? 'Active',
    },
  })
  const isStatusChanged = Boolean(dirtyFields.status)

  function submit(data: GoalFormInput) {
    onSubmit({
      title: data.title,
      description: emptyToNull(data.description),
      goal_type: data.goal_type,
      target_value: data.target_value,
      subject: emptyToNull(data.subject),
      start_date: data.start_date || null,
      deadline: data.deadline || null,
      ...(isStatusChanged ? { status: data.status } : {}),
    })
  }

  return (
    <form className="form" onSubmit={handleSubmit(submit)} noValidate>
      <div className="form-grid form-grid-goal">
        <label>
          Title
          <input
            {...register('title')}
            maxLength={255}
            placeholder="40 hours of SQL"
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title ? <span className="inline-error">{errors.title.message}</span> : null}
        </label>

        <label>
          Target
          <input
            {...register('target_value', { valueAsNumber: true })}
            type="number"
            min="1"
            max="100000"
            aria-invalid={Boolean(errors.target_value)}
          />
          {errors.target_value ? (
            <span className="inline-error">{errors.target_value.message}</span>
          ) : null}
        </label>

        <label>
          Measured in
          <select {...register('goal_type')}>
            <option value="Hours">Hours</option>
            <option value="Problems">Problems solved</option>
            <option value="Sessions">Sessions</option>
          </select>
        </label>
      </div>

      <div className="form-grid form-grid-3">
        <label>
          Subject (optional)
          <span className="field-hint">Empty counts every subject.</span>
          <input
            {...register('subject')}
            maxLength={100}
            list="goal-subjects"
            placeholder="Any subject"
          />
          <Suggestions id="goal-subjects" values={subjects} />
        </label>

        <label>
          Count from (optional)
          <span className="field-hint">Empty includes everything logged so far.</span>
          <input {...register('start_date')} type="date" />
        </label>

        <label>
          Deadline (optional)
          <span className="field-hint">Shows the pace you need.</span>
          <input {...register('deadline')} type="date" aria-invalid={Boolean(errors.deadline)} />
          {errors.deadline ? <span className="inline-error">{errors.deadline.message}</span> : null}
        </label>
      </div>

      <label>
        Why it matters (optional)
        <textarea {...register('description')} rows={2} maxLength={5000} />
      </label>

      {goal ? (
        <label>
          Status
          <select {...register('status')}>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
        </label>
      ) : null}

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
          {isSubmitting ? 'Saving…' : goal ? 'Update goal' : 'Create goal'}
        </button>
      </div>
    </form>
  )
}
