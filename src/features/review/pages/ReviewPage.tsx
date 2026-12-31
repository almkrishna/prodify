import { useQuery } from '@tanstack/react-query'
import {
  AlarmClock,
  BookOpen,
  CalendarCheck,
  Code2,
  Focus,
  Lightbulb,
  type LucideIcon,
  Rocket,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { PageHeader } from '../../../shared/components/PageHeader'
import { PageSkeleton } from '../../../shared/components/PageSkeleton'
import { QueryError } from '../../../shared/components/QueryError'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import {
  formatDateLabel,
  formatHoursAsDuration,
  percentChange,
  pluralize,
} from '../../../shared/lib/format'
import { ReviewPrompts } from '../components/ReviewPrompts'
import { reviewService } from '../services/reviewService'
import type { PeriodStats, Suggestion, WeeklyReview } from '../types/review'

const KIND_META: Record<string, { icon: LucideIcon; tone: string }> = {
  consistency: { icon: CalendarCheck, tone: '' },
  trend: { icon: TrendingUp, tone: 'success' },
  practice: { icon: Code2, tone: 'coding' },
  rhythm: { icon: AlarmClock, tone: 'warning' },
  focus: { icon: Focus, tone: 'warning' },
  timing: { icon: AlarmClock, tone: '' },
  retention: { icon: Lightbulb, tone: '' },
  detail: { icon: BookOpen, tone: 'coding' },
  start: { icon: Rocket, tone: 'success' },
}

type NumericStat =
  'total_hours' | 'study_hours' | 'coding_hours' | 'days_active' | 'sessions' | 'problems_solved'

const STATS: { key: NumericStat; label: string; isHours?: boolean }[] = [
  { key: 'total_hours', label: 'Total time', isHours: true },
  { key: 'study_hours', label: 'Study', isHours: true },
  { key: 'coding_hours', label: 'Coding', isHours: true },
  { key: 'days_active', label: 'Active days' },
  { key: 'sessions', label: 'Sessions' },
  { key: 'problems_solved', label: 'Problems solved' },
]

function Delta({ current, previous }: { current: number; previous: number }) {
  const change = percentChange(current, previous)
  if (change === null) return <span className="delta up">None at this point last week</span>
  if (change === 0) return <span className="delta">Same as last week</span>
  return (
    <span className={`delta ${change > 0 ? 'up' : 'down'}`}>
      {change > 0 ? '+' : '−'}
      {Math.abs(change)}% on last week
    </span>
  )
}

function Comparison({ current, previous }: { current: PeriodStats; previous: PeriodStats }) {
  return (
    <div className="compare-grid">
      {STATS.map(({ key, label, isHours }) => (
        <div className="item compare-item" key={key}>
          <span>{label}</span>
          <strong>{isHours ? formatHoursAsDuration(current[key]) : current[key]}</strong>
          <Delta current={current[key]} previous={previous[key]} />
        </div>
      ))}
    </div>
  )
}

function SuggestionCard({ suggestion }: { suggestion: Suggestion }) {
  const { icon: Icon, tone } = KIND_META[suggestion.kind] ?? { icon: Lightbulb, tone: '' }
  return (
    <article className="item suggestion">
      <div className={`metric-icon large ${tone}`.trim()}>
        <Icon size={18} aria-hidden="true" />
      </div>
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

function weekSummary(review: WeeklyReview): string {
  const { top_subject: subject, average_focus: focus } = review.current
  const today = formatDateLabel(review.generated_for, { weekday: 'long' })
  return [
    `Compared with last week up to ${today}.`,
    subject ? `Most time went to ${subject}.` : '',
    focus ? `Average focus ${focus} of 5.` : '',
  ]
    .filter(Boolean)
    .join(' ')
}

function ReviewContent({ review }: { review: WeeklyReview }) {
  return (
    <>
      <section className="panel">
        <SectionHeading
          title={`${formatDateLabel(review.current.start_date)} to ${formatDateLabel(review.current.end_date)}`}
          description={weekSummary(review)}
          action={
            review.weeks_streak > 0 ? (
              <span className="pill success">
                {pluralize(review.weeks_streak, 'week')} on target
              </span>
            ) : undefined
          }
        />
        <Comparison current={review.current} previous={review.previous_to_date} />
      </section>

      <section className="panel">
        <SectionHeading
          title="What to do next"
          description="Based only on what you logged in the last 30 days."
        />
        {review.suggestions.length === 0 ? (
          <EmptyState description="Nothing to suggest yet. Log a few sessions first." />
        ) : (
          <div className="item-list">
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
        <SectionHeading title="This week's takeaways" description="Read them back once." />
        {review.takeaways.length === 0 ? (
          <EmptyState description="No takeaways this week. Add one when you log a session." />
        ) : (
          <ul className="takeaway-list">
            {review.takeaways.map((item) => (
              <li key={item.activity_id}>
                <strong>{item.takeaway}</strong>
                <span>
                  {[
                    formatDateLabel(item.activity_date, { weekday: 'long' }),
                    item.activity_name,
                    item.subject,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </li>
            ))}
          </ul>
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
        documentTitle="Weekly review"
        eyebrow="Improve"
        title="Weekly review"
        subtitle="What happened, what changed, and the one or two things worth doing about it."
      />

      {reviewQuery.isLoading ? <PageSkeleton /> : null}
      {reviewQuery.isError && !reviewQuery.data ? (
        <QueryError
          title="Unable to load the review"
          error={reviewQuery.error}
          onRetry={reviewQuery.refetch}
        />
      ) : null}
      {reviewQuery.data ? <ReviewContent review={reviewQuery.data} /> : null}
    </>
  )
}
