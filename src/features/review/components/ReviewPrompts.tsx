import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Brain, Eye } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { formatDateLabel } from '../../../shared/lib/format'
import { reviewService } from '../services/reviewService'
import type { RecordReviewPayload, ReviewPrompt } from '../types/review'

type ReviewPromptsProps = {
  limit?: number
  compact?: boolean
}

function PromptCard({
  prompt,
  onAnswer,
  isSaving,
}: {
  prompt: ReviewPrompt
  onAnswer: (rating: RecordReviewPayload['recall_rating']) => void
  isSaving: boolean
}) {
  const [revealed, setRevealed] = useState(false)
  const subjectLabel = [prompt.subject, prompt.topic].filter(Boolean).join(' · ')

  return (
    <article className="prompt">
      <div className="prompt-head">
        <span>
          {prompt.stage_days}-day check · logged {formatDateLabel(prompt.activity_date)}
        </span>
        {subjectLabel ? <span className="badge badge-muted">{subjectLabel}</span> : null}
      </div>
      <p className="prompt-question">What did you take away from "{prompt.activity_name}"?</p>

      {revealed ? (
        <>
          <p className="prompt-answer">{prompt.takeaway}</p>
          <div className="prompt-actions" role="group" aria-label="How well did you remember?">
            <button
              type="button"
              className="btn-secondary btn-sm"
              disabled={isSaving}
              onClick={() => onAnswer(1)}
            >
              Forgot
            </button>
            <button
              type="button"
              className="btn-secondary btn-sm"
              disabled={isSaving}
              onClick={() => onAnswer(2)}
            >
              Partly
            </button>
            <button
              type="button"
              className="btn-primary btn-sm"
              disabled={isSaving}
              onClick={() => onAnswer(3)}
            >
              Remembered
            </button>
          </div>
        </>
      ) : (
        <div className="prompt-actions">
          <button type="button" className="btn-secondary btn-sm" onClick={() => setRevealed(true)}>
            <Eye size={14} />
            Think first, then reveal
          </button>
        </div>
      )}
    </article>
  )
}

export function ReviewPrompts({ limit, compact = false }: ReviewPromptsProps) {
  const queryClient = useQueryClient()
  const promptsQuery = useQuery({
    queryKey: queryKeys.reviewPrompts,
    queryFn: reviewService.getPrompts,
  })
  const [error, setError] = useState<string | null>(null)

  const recordMutation = useMutation({
    mutationFn: reviewService.record,
    onSuccess: async () => {
      setError(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.reviewPrompts }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
      ])
    },
    onError: (mutationError) => setError(getErrorMessage(mutationError)),
  })

  const items = promptsQuery.data?.items ?? []
  const shown = limit ? items.slice(0, limit) : items

  if (compact && !promptsQuery.isLoading && items.length === 0) {
    return null
  }

  return (
    <section className="panel" id="recall" aria-label="Recall checks">
      <div className="section-heading">
        <div>
          <h2>
            <Brain size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} aria-hidden="true" />
            Recall checks
          </h2>
          <p>
            {promptsQuery.data?.total_due
              ? `${promptsQuery.data.total_due} due. Each takeaway comes back after 3, 7 and 30 days.`
              : 'Takeaways come back after 3, 7 and 30 days so you can check what stuck.'}
          </p>
        </div>
      </div>

      {promptsQuery.isLoading ? <div className="skeleton" style={{ height: 90 }} /> : null}
      {promptsQuery.isError ? (
        <EmptyState description={getErrorMessage(promptsQuery.error)} />
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      {!promptsQuery.isLoading && items.length === 0 ? (
        <EmptyState
          title="Nothing due"
          description="Write a one-line takeaway when you log a session and it will show up here for a recall check."
        />
      ) : null}

      {shown.length > 0 ? (
        <div className="prompt-list">
          {shown.map((prompt) => (
            <PromptCard
              key={`${prompt.activity_id}-${prompt.stage_days}`}
              prompt={prompt}
              isSaving={recordMutation.isPending}
              onAnswer={(rating) =>
                recordMutation.mutate({
                  activity_id: prompt.activity_id,
                  stage_days: prompt.stage_days,
                  recall_rating: rating,
                })
              }
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}
