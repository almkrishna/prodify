import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Code2, ExternalLink, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'

import type { Activity, CodingDetailsPayload } from '../types/activity'

const codingDetailsSchema = z.object({
  language: z.string().max(100).optional(),
  platform: z.string().max(100).optional(),
  project_name: z.string().max(255).optional(),
  problem_name: z.string().max(255).optional(),
  problems_solved: z.number().int().min(0).max(1000),
  repository_url: z.string().max(2048).optional(),
})

type CodingDetailsFormInput = z.infer<typeof codingDetailsSchema>

type CodingDetailsCardProps = {
  activity: Activity
  isSaving: boolean
  isDeleting: boolean
  onSave: (payload: CodingDetailsPayload) => Promise<void>
  onDelete: () => void
}

function toOptionalText(value: string | undefined) {
  const normalized = value?.trim() ?? ''
  return normalized ? normalized : null
}

export function CodingDetailsCard({
  activity,
  isDeleting,
  isSaving,
  onDelete,
  onSave,
}: CodingDetailsCardProps) {
  const [isEditing, setIsEditing] = useState(activity.coding_details === null)
  const [error, setError] = useState<string | null>(null)
  const details = activity.coding_details

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CodingDetailsFormInput>({
    resolver: zodResolver(codingDetailsSchema),
    defaultValues: {
      language: details?.language ?? undefined,
      platform: details?.platform ?? undefined,
      project_name: details?.project_name ?? undefined,
      problem_name: details?.problem_name ?? undefined,
      problems_solved: details?.problems_solved ?? 0,
      repository_url: details?.repository_url ?? undefined,
    },
  })

  async function processSubmit(data: CodingDetailsFormInput) {
    setError(null)
    try {
      await onSave({
        language: toOptionalText(data.language),
        platform: toOptionalText(data.platform),
        project_name: toOptionalText(data.project_name),
        problem_name: toOptionalText(data.problem_name),
        problems_solved: data.problems_solved,
        repository_url: toOptionalText(data.repository_url),
      })
      setIsEditing(false)
    } catch {
      setError('Unable to save coding details. Please try again.')
    }
  }

  if (!isEditing && details) {
    return (
      <div className="coding-details-card">
        <div className="coding-details-header">
          <div>
            <span className="activity-pill coding">Coding details</span>
            <h4>
              {details.language || 'Coding'} {details.platform ? `on ${details.platform}` : ''}
            </h4>
          </div>
          <div className="timeline-actions">
            <button
              type="button"
              className="icon-button"
              aria-label="Edit coding details"
              onClick={() => setIsEditing(true)}
            >
              <Pencil size={16} />
            </button>
            <button
              type="button"
              className="icon-button danger"
              aria-label="Delete coding details"
              disabled={isDeleting}
              onClick={onDelete}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        <dl className="activity-meta">
          {details.project_name ? (
            <div>
              <dt>Project</dt>
              <dd>{details.project_name}</dd>
            </div>
          ) : null}
          {details.problem_name ? (
            <div>
              <dt>Problem</dt>
              <dd>{details.problem_name}</dd>
            </div>
          ) : null}
          <div>
            <dt>Problems</dt>
            <dd>{details.problems_solved}</dd>
          </div>
        </dl>

        {details.repository_url ? (
          <a
            className="repository-link"
            href={details.repository_url}
            rel="noreferrer"
            target="_blank"
          >
            <ExternalLink size={14} />
            Repository
          </a>
        ) : null}
      </div>
    )
  }

  return (
    <form className="coding-details-form form" onSubmit={handleSubmit(processSubmit)}>
      <div className="coding-details-title">
        <Code2 size={18} />
        <strong>{details ? 'Edit coding details' : 'Add coding details'}</strong>
      </div>

      <div className="form-grid keep-2">
        <label>
          Language
          <input {...register('language')} placeholder="Python" />
        </label>
        <label>
          Platform
          <input {...register('platform')} placeholder="LeetCode" />
        </label>
      </div>

      <div className="form-grid keep-2">
        <label>
          Project
          <input {...register('project_name')} />
        </label>
        <label>
          Problem
          <input {...register('problem_name')} />
        </label>
      </div>

      <div className="form-grid keep-2">
        <label>
          Problems solved
          <input
            {...register('problems_solved', { valueAsNumber: true })}
            type="number"
            min="0"
            max="1000"
          />
        </label>
        <label>
          Repository URL
          <input {...register('repository_url')} type="url" />
        </label>
      </div>

      {errors.problems_solved && <p className="form-error">{errors.problems_solved.message}</p>}
      {error ? <p className="form-error">{error}</p> : null}

      <div className="form-actions">
        {details ? (
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setIsEditing(false)}
          >
            Cancel
          </button>
        ) : null}
        <button type="submit" className="btn-primary btn-sm" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save coding details'}
        </button>
      </div>
    </form>
  )
}
