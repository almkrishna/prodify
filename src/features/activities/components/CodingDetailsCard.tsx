import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { getErrorMessage } from '../../../core/api/unwrap'
import { activityDependentKeys } from '../../../core/constants/queryKeys'
import { Suggestions } from '../../../shared/components/Suggestions'
import { useToast } from '../../../shared/components/toastContext'
import { useInvalidate } from '../../../shared/hooks/useInvalidate'
import { emptyToNull } from '../../../shared/lib/text'
import { useVocabulary } from '../hooks/useVocabulary'
import { activityService } from '../services/activityService'
import type { Activity, CodingDetails, CodingDetailsPayload } from '../types/activity'

const codingDetailsSchema = z.object({
  language: z.string().max(100),
  platform: z.string().max(100),
  project_name: z.string().max(255),
  problem_name: z.string().max(255),
  problems_solved: z
    .number('Enter a number, 0 if none.')
    .int('Enter a whole number.')
    .min(0, 'Enter 0 or more.')
    .max(1000, 'Enter 1000 or fewer.'),
  repository_url: z
    .string()
    .trim()
    .max(2048)
    .refine((value) => !value || /^https?:\/\/\S+$/i.test(value), {
      message: 'Enter a full link starting with https://.',
    }),
})

type CodingDetailsFormInput = z.infer<typeof codingDetailsSchema>

function toPayload(details: CodingDetails): CodingDetailsPayload {
  return {
    language: details.language,
    platform: details.platform,
    project_name: details.project_name,
    problem_name: details.problem_name,
    problems_solved: details.problems_solved,
    repository_url: details.repository_url,
  }
}

function CodingDetailsForm({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  const details = activity.coding_details
  const vocabulary = useVocabulary()
  const invalidate = useInvalidate(activityDependentKeys)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CodingDetailsFormInput>({
    resolver: zodResolver(codingDetailsSchema),
    defaultValues: {
      language: details?.language ?? '',
      platform: details?.platform ?? '',
      project_name: details?.project_name ?? '',
      problem_name: details?.problem_name ?? '',
      problems_solved: details?.problems_solved ?? 0,
      repository_url: details?.repository_url ?? '',
    },
  })

  const mutation = useMutation({
    mutationFn: (data: CodingDetailsFormInput) => {
      const payload = {
        language: emptyToNull(data.language),
        platform: emptyToNull(data.platform),
        project_name: emptyToNull(data.project_name),
        problem_name: emptyToNull(data.problem_name),
        problems_solved: data.problems_solved,
        repository_url: emptyToNull(data.repository_url),
      }
      return details
        ? activityService.updateCodingDetails(activity.id, payload)
        : activityService.createCodingDetails(activity.id, payload)
    },
    onSuccess: async () => {
      await invalidate()
      onClose()
    },
  })

  return (
    <form
      className="coding-details form"
      onSubmit={handleSubmit((data) => mutation.mutate(data))}
      noValidate
      aria-label={`Coding details for ${activity.activity_name}`}
    >
      <div className="form-grid keep-2">
        <label>
          Language
          <input {...register('language')} list={`languages-${activity.id}`} placeholder="Python" />
          <Suggestions id={`languages-${activity.id}`} values={vocabulary.languages} />
        </label>
        <label>
          Platform
          <input
            {...register('platform')}
            list={`platforms-${activity.id}`}
            placeholder="LeetCode"
          />
          <Suggestions id={`platforms-${activity.id}`} values={vocabulary.platforms} />
        </label>
        <label>
          Project
          <input {...register('project_name')} />
        </label>
        <label>
          Problem
          <input {...register('problem_name')} />
        </label>
        <label>
          Problems solved
          <input
            {...register('problems_solved', { valueAsNumber: true })}
            type="number"
            min="0"
            max="1000"
          />
          {errors.problems_solved ? (
            <span className="inline-error">{errors.problems_solved.message}</span>
          ) : null}
        </label>
        <label>
          Repository link
          <input {...register('repository_url')} type="url" placeholder="https://github.com/…" />
          {errors.repository_url ? (
            <span className="inline-error">{errors.repository_url.message}</span>
          ) : null}
        </label>
      </div>

      {mutation.isError ? (
        <p className="form-error" role="alert">
          {getErrorMessage(mutation.error, 'Unable to save the coding details.')}
        </p>
      ) : null}

      <div className="form-actions">
        <button type="button" className="btn-secondary btn-sm" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn-primary btn-sm" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving…' : 'Save details'}
        </button>
      </div>
    </form>
  )
}

/** Language, platform and problems of a coding session; collapsed until there is something. */
export function CodingDetailsCard({ activity }: { activity: Activity }) {
  const [isEditing, setIsEditing] = useState(false)
  const showToast = useToast()
  const invalidate = useInvalidate(activityDependentKeys)
  const details = activity.coding_details

  const restoreMutation = useMutation({
    mutationFn: (payload: CodingDetailsPayload) =>
      activityService.createCodingDetails(activity.id, payload),
    onSuccess: invalidate,
    onError: (error) => showToast(getErrorMessage(error), { tone: 'danger' }),
  })

  const deleteMutation = useMutation({
    mutationFn: (removed: CodingDetails) =>
      activityService.removeCodingDetails(activity.id).then(() => removed),
    onSuccess: async (removed) => {
      showToast('Coding details removed.', {
        action: { label: 'Undo', onClick: () => restoreMutation.mutate(toPayload(removed)) },
      })
      await invalidate()
    },
    onError: (error) => showToast(getErrorMessage(error), { tone: 'danger' }),
  })

  if (isEditing) {
    return <CodingDetailsForm activity={activity} onClose={() => setIsEditing(false)} />
  }

  if (!details) {
    return (
      <button
        type="button"
        className="btn-ghost btn-sm add-details"
        onClick={() => setIsEditing(true)}
      >
        <Plus size={14} aria-hidden="true" />
        Add language, platform or problems
      </button>
    )
  }

  const facts = [
    { label: 'Language', value: details.language },
    { label: 'Platform', value: details.platform },
    { label: 'Project', value: details.project_name },
    { label: 'Problem', value: details.problem_name },
    { label: 'Problems solved', value: details.problems_solved || null },
  ].filter((fact) => fact.value !== null)

  return (
    <div className="coding-details coding-details-view">
      <dl className="activity-meta">
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
        {details.repository_url ? (
          <div>
            <dt>Repository</dt>
            <dd>
              <a href={details.repository_url} rel="noreferrer" target="_blank">
                Open
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            </dd>
          </div>
        ) : null}
      </dl>
      <div className="timeline-actions">
        <button
          type="button"
          className="icon-button"
          aria-label={`Edit coding details of ${activity.activity_name}`}
          onClick={() => setIsEditing(true)}
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          className="icon-button danger"
          aria-label={`Remove coding details of ${activity.activity_name}`}
          disabled={deleteMutation.isPending}
          onClick={() => deleteMutation.mutate(details)}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  )
}
