import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import type { Goal, GoalPayload } from '../types/goal'

const goalSchema = z.object({
  title: z.string().trim().min(2, 'Title must contain at least 2 characters.').max(255),
  description: z.string().trim().max(5000).optional(),
  goal_type: z.enum(['Hours', 'Problems', 'Sessions']),
  target_value: z.number().int().positive().max(100000),
  deadline: z.string().optional(),
  status: z.enum(['Active', 'Completed', 'Archived']),
})

type GoalFormInput = z.infer<typeof goalSchema>

type GoalFormProps = {
  goal?: Goal | null
  error: string | null
  isSubmitting: boolean
  onCancel: () => void
  onSubmit: (payload: GoalPayload) => Promise<void>
}

function toOptionalText(value: string) {
  const normalized = value.trim()
  return normalized ? normalized : null
}

export function GoalForm({ goal, error, isSubmitting, onCancel, onSubmit }: GoalFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GoalFormInput>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: goal?.title ?? '',
      description: goal?.description ?? '',
      goal_type: goal?.goal_type ?? 'Hours',
      target_value: goal ? goal.target_value : 10,
      deadline: goal?.deadline ?? undefined,
      status: goal?.status ?? 'Active',
    },
  })

  async function processSubmit(data: GoalFormInput) {
    await onSubmit({
      title: data.title.trim(),
      description: toOptionalText(data.description ?? ''),
      goal_type: data.goal_type,
      target_value: data.target_value,
      deadline: data.deadline || null,
      status: data.status,
    })
  }

  return (
    <form className="form" onSubmit={handleSubmit(processSubmit)}>
      <label>
        Title
        <input {...register('title')} placeholder="Master SQL" required />
      </label>

      <label>
        Description
        <textarea
          {...register('description')}
          rows={3}
          placeholder="What are you working toward?"
        />
      </label>

      <div className="form-grid">
        <label>
          Goal type
          <select {...register('goal_type')} defaultValue={goal?.goal_type ?? 'Hours'}>
            <option value="Hours">Hours</option>
            <option value="Problems">Problems</option>
            <option value="Sessions">Sessions</option>
          </select>
        </label>

        <label>
          Target value
          <input
            {...register('target_value', { valueAsNumber: true })}
            type="number"
            min="1"
            max="100000"
            required
          />
        </label>
      </div>

      <div className="form-grid">
        <label>
          Deadline
          <input {...register('deadline')} type="date" />
        </label>

        <label>
          Status
          <select {...register('status')} defaultValue={goal?.status ?? 'Active'}>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
        </label>
      </div>

      {errors.title && <p className="form-error">{errors.title.message}</p>}
      {errors.target_value && <p className="form-error">{errors.target_value.message}</p>}
      {error ? <p className="form-error">{error}</p> : null}

      <div className="form-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : goal ? 'Update goal' : 'Create goal'}
        </button>
      </div>
    </form>
  )
}
