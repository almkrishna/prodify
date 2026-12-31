import { useQuery } from '@tanstack/react-query'
import {
  AlarmClock,
  BookOpen,
  CalendarCheck,
  Code2,
  Focus,
  Lightbulb,
  Rocket,
  TrendingUp,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { PageHeader } from '../../../shared/components/PageHeader'
import { formatDateLabel, formatHours, percentChange } from '../../../shared/lib/format'
import { ReviewPrompts } from '../components/ReviewPrompts'
import { reviewService } from '../services/reviewService'
import type { PeriodStats, Suggestion, WeeklyReview } from '../types/review'

const KIND_ICON: Record<string, { icon: ReactNode; tone: string }> = {
  consistency: { icon: <CalendarCheck size={18} />, tone: '' },
  trend: { icon: <TrendingUp size={18} />, tone: 'success' },
  practice: { icon: <Code2 size={18} />, tone: 'coding' },
  rhythm: { icon: <AlarmClock size={18} />, tone: 'warning' },
  focus: { icon: <Focus size={18} />, tone: 'warning' },
  timing: { icon: <AlarmClock size={18} />, tone: '' },
  retention: { icon: <Lightbulb size={18} />, tone: '' },
  detail: { icon: <BookOpen size={18} />, tone: 'coding' },
  start: { icon: <Rocket size={18} />, tone: 'success' },
}

function Delta({
  current,
  previous,
  suffix = '',
}: {
  current: number
  previous: number
  suffix?: string
}) {
  const change = percentChange(current, previous)
  if (change === null) {
    return <span className="delta up">new</span>
  }
  if (change === 0) {
    return <span className="delta flat">same as last week{suffix}</span>
  }
  return (
    <span className={`delta ${change > 0 ? 'up' : 'down'}`}>
      {change > 0 ? '+' : ''}
      {change}% vs last week{suffix}
    </span>
  )
}

function Comparison({ current, previous }: { current: PeriodStats; previous: PeriodStats }) {
  return (
    <div className="compare-grid">
      <div className="compare-item">
        <span>Total hours</span>
        <strong>{formatHours(current.total_hours)}</strong>
        <Delta current={current.total_hours} previous={previous.total_hours} />
      </div>
      <div className="compare-item">
        <span>Study</span>
        <strong style={{ color: 'var(--study)' }}>{formatHours(current.study_hours)}</strong>
        <Delta current={current.study_hours} previous={previous.study_hours} />
      </div>
      <div className="compare-item">
        <span>Coding</span>
        <strong style={{ color: 'var(--coding)' }}>{formatHours(current.coding_hours)}</strong>
        <Delta current={current.coding_hours} previous={previous.coding_hours} />
      </div>
      <div className="compare-item">
        <span>Active days</span>
        <strong>{current.days_active}</strong>
        <Delta current={current.days_active} previous={previous.days_active} />
      </div>
      <div className="compare-item">
        <span>Sessions</span>
        <strong>{current.sessions}</strong>
        <Delta current={current.sessions} previous={previous.sessions} />
      </div>
      <div className="compare-item">
        <span>Problems solved</span>
        <strong>{current.problems_solved}</strong>
        <Delta current={current.problems_solved} previous={previous.problems_solved} />
      </div>
    </div>
  )
}

function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const meta = KIND_ICON[suggestion.kind] ?? KIND_ICON.consistency
  return (
    <article className="suggestion">
      <div className={`suggestion-icon ${meta.tone}`.trim()}>{meta.icon}</div>
      <div>
        <h3>{suggestion.title}</h3>
        <p>{suggestion.description}</p>
      </div>
      {suggestion.action_path && suggestion.action_label ? (
        <Link className="btn-secondary btn-sm" to={suggestion.action_path}>
          {suggestion.action_label}
        </Link>
      ) : null}
    </article>
  )
}

function ReviewContent({ review }: { review: WeeklyReview }) {
  return (
    <>
      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>
              Week of {formatDateLabel(review.current.start_date)} to{' '}
              {formatDateLabel(review.current.end_date)}
            </h2>
            <p>
              Compared with the previous week.
              {review.current.top_subject
                ? ` Most time went to ${review.current.top_subject}.`
                : ''}
              {review.current.average_focus
                ? ` Average focus ${review.current.average_focus}/5.`
                : ''}
            </p>
          </div>
          <span className="badge badge-success">{review.weeks_streak} weeks on target</span>
        </div>
        <Comparison current={review.current} previous={review.previous} />
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>What to do next</h2>
            <p>Generated from your own data. No generic advice.</p>
          </div>
        </div>
        {review.suggestions.length === 0 ? (
          <EmptyState description="Nothing to suggest yet. Log a few sessions first." />
        ) : (
          <div className="suggestion-list">
            {review.suggestions.map((suggestion) => (
              <SuggestionCard
                key={`${suggestion.kind}-${suggestion.title}`}
                suggestion={suggestion}
              />
            ))}
          </div>
        )}
      </section>

      <ReviewPrompts />

      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>This week's takeaways</h2>
            <p>One line per session. Read them back; it is the cheapest review there is.</p>
          </div>
        </div>
        {review.takeaways.length === 0 ? (
          <EmptyState description="No takeaways written this week. Add one when you log a session." />
        ) : (
          <div className="takeaway-list">
            {review.takeaways.map((item) => (
              <article className="takeaway-item" key={item.activity_id}>
                <span>
                  {formatDateLabel(item.activity_date, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                  {' · '}
                  {item.activity_name}
                  {item.subject ? ` · ${item.subject}` : ''}
                </span>
                <strong>{item.takeaway}</strong>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

export function ReviewPage() {
  const reviewQuery = useQuery({
    queryKey: queryKeys.reviewWeekly,
    queryFn: reviewService.getWeekly,
  })

  return (
    <>
      <PageHeader
        eyebrow="Improve"
        title="Weekly review"
        subtitle="The third step of Track, Analyze, Improve. What happened, what changed, and the one or two things worth doing about it."
      />

      {reviewQuery.isLoading ? (
        <>
          <div className="skeleton" style={{ height: 160, marginBottom: 18 }} />
          <div className="skeleton" style={{ height: 200 }} />
        </>
      ) : null}

      {reviewQuery.isError ? (
        <EmptyState
          title="Unable to load the review"
          description={getErrorMessage(reviewQuery.error)}
          action={
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void reviewQuery.refetch()}
            >
              Try again
            </button>
          }
        />
      ) : null}

      {reviewQuery.data ? <ReviewContent review={reviewQuery.data} /> : null}
    </>
  )
}
