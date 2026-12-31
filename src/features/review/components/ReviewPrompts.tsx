import { useMutation, useQuery } from '@tanstack/react-query'
import { Brain, Eye } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { QueryError } from '../../../shared/components/QueryError'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import { useToast } from '../../../shared/components/toastContext'
import { useInvalidate } from '../../../shared/hooks/useInvalidate'
import { formatDateLabel, pluralize } from '../../../shared/lib/format'
import { reviewService } from '../services/reviewService'
import type { RecordReviewPayload, ReviewPrompt } from '../types/review'

type Rating = RecordReviewPayload['recall_rating']

const ANSWERS: { rating: Rating; label: string; result: string }[] = [
  { rating: 1, label: 'Forgot', result: 'No problem. It comes back in 3 days.' },
  { rating: 2, label: 'Partly', result: 'Noted. You get this one again within a week.' },
  { rating: 3, label: 'Remembered', result: 'Nice. The next check waits longer.' },
]
const REVIEW_KEYS = [queryKeys.reviewPrompts, queryKeys.dashboard]

type ReviewPromptsProps = {
  limit?: number
  /** On the dashboard: hidden entirely when nothing is due. */
  compact?: boolean
}

function PromptCard({
  prompt,
  onAnswer,
  isSaving,
}: {
  prompt: ReviewPrompt
  onAnswer: (rating: Rating) => void
  isSaving: boolean
}) {
  const [isRevealed, setIsRevealed] = useState(false)
  const subject = [prompt.subject, prompt.topic].filter(Boolean).join(' · ')

  return (
    <article className="item prompt">
      <div className="prompt-head">
        <span>Logged {formatDateLabel(prompt.activity_date)}</span>
        {subject ? <span className="pill">{subject}</span> : null}
      </div>
      <p className="prompt-question">What did you take away from “{prompt.activity_name}”?</p>

      {isRevealed ? (
        <>
          <p className="prompt-answer">{prompt.takeaway}</p>
          <div className="chip-row" role="group" aria-label="How well did you remember?">
            {ANSWERS.map((answer) => (
              <button
                key={answer.rating}
                type="button"
                className={`btn-sm ${answer.rating === 3 ? 'btn-primary' : 'btn-secondary'}`}
                disabled={isSaving}
                onClick={() => onAnswer(answer.rating)}
              >
                {answer.label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button type="button" className="btn-secondary btn-sm" onClick={() => setIsRevealed(true)}>
          <Eye size={14} aria-hidden="true" />
          Think first, then reveal
        </button>
      )}
    </article>
  )
}

export function ReviewPrompts({ limit, compact = false }: ReviewPromptsProps) {
  const showToast = useToast()
  const invalidate = useInvalidate(REVIEW_KEYS)
  const promptsQuery = useQuery({
    queryKey: queryKeys.reviewPrompts,
    queryFn: reviewService.getPrompts,
  })

  const recordMutation = useMutation({
    mutationFn: reviewService.record,
    onSuccess: async (_, { recall_rating: rating }) => {
      showToast(ANSWERS.find((answer) => answer.rating === rating)?.result ?? 'Saved.')
      await invalidate()
    },
    onError: async (error) => {
      showToast(getErrorMessage(error), { tone: 'danger' })
      await invalidate() // e.g. already answered in another tab
    },
  })

  const items = promptsQuery.data?.items ?? []
  const shown = limit ? items.slice(0, limit) : items
  const totalDue = promptsQuery.data?.total_due ?? 0
  const nextDate = promptsQuery.data?.next_due_date

  if (compact && items.length === 0) {
    return null
  }

  return (
    <section className="panel" id="recall" aria-label="Recall checks">
      <SectionHeading
        icon={Brain}
        title={totalDue ? `${pluralize(totalDue, 'recall check')} due` : 'Recall checks'}
        description="Your takeaways come back after 3, 7 and 30 days, sooner when you forget one."
        action={
          totalDue > shown.length && compact ? <Link to="/review#recall">See all</Link> : undefined
        }
      />

      {promptsQuery.isLoading ? <div className="skeleton" style={{ height: 90 }} /> : null}
      {promptsQuery.isError ? (
        <QueryError
          title="Unable to load your recall checks"
          error={promptsQuery.error}
          onRetry={promptsQuery.refetch}
        />
      ) : null}

      {promptsQuery.isSuccess && items.length === 0 ? (
        <EmptyState
          title="Nothing due"
          description={
            nextDate
              ? `The next check comes up on ${formatDateLabel(nextDate, { weekday: 'long', month: 'long', day: 'numeric' })}.`
              : 'Write a one-line takeaway when you log a session. It comes back here as a question.'
          }
        />
      ) : null}

      <div className={compact ? 'item-list prompts-in-row' : 'item-list'}>
        {shown.map((prompt) => (
          <PromptCard
            key={`${prompt.activity_id}-${prompt.stage_days}-${prompt.due_date}`}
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
    </section>
  )
}
