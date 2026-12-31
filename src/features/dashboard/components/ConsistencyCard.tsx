import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'

import { pluralize } from '../../../shared/lib/format'
import type { ConsistencySummary } from '../types/dashboard'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const STATUS_COPY: Record<
  ConsistencySummary['status'],
  { title: string; description: (c: ConsistencySummary) => string; color: string }
> = {
  achieved: {
    title: 'Weekly target hit',
    description: (c) =>
      `${c.days_active} of ${c.target_days} days done. The rest of the week is a bonus.`,
    color: 'var(--success)',
  },
  on_track: {
    title: 'On track',
    description: (c) =>
      `${pluralize(c.target_days - c.days_active, 'more day', 'more days')} with ${c.days_remaining} left. A 20-minute session counts.`,
    color: 'var(--accent)',
  },
  at_risk: {
    title: 'Every remaining day counts',
    description: (c) =>
      `${c.target_days - c.days_active} more needed and ${pluralize(c.days_remaining, 'day')} left. Keep sessions short so they happen.`,
    color: 'var(--warning)',
  },
  missed: {
    title: 'Next week starts clean',
    description: (c) =>
      `${c.days_active} of ${c.target_days} days this week. Busy weeks happen; the target resets on Monday.`,
    color: 'var(--accent-2)',
  },
}

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

export function ConsistencyCard({
  consistency,
  today,
}: {
  consistency: ConsistencySummary
  today: string
}) {
  const copy = STATUS_COPY[consistency.status]
  const percent = Math.min(
    100,
    Math.round((consistency.days_active / consistency.target_days) * 100),
  )
  const todayIndex = daysBetween(consistency.week_start, today)

  return (
    <section className="consistency-card" aria-label="Weekly consistency">
      <div className="consistency-head">
        <div>
          <p className="eyebrow">This week</p>
          <h2>{copy.title}</h2>
          <p>{copy.description(consistency)}</p>
        </div>
        <Link className="btn-ghost btn-sm" to="/settings#consistency">
          Target: {pluralize(consistency.target_days, 'day')} a week
        </Link>
      </div>

      <div className="consistency-body">
        <div
          className="progress-ring"
          style={{
            ['--ring-value' as string]: `${percent}%`,
            ['--ring-color' as string]: copy.color,
          }}
          role="img"
          aria-label={`${consistency.days_active} of ${consistency.target_days} days`}
        >
          <div className="ring-label">
            <strong>{consistency.days_active}</strong>
            <span>of {consistency.target_days} days</span>
          </div>
        </div>

        <div className="week-dots" aria-hidden="true">
          {WEEKDAYS.map((label, index) => {
            const active = consistency.active_weekdays.includes(index)
            const isToday = index === todayIndex
            const future = index > todayIndex
            return (
              <div
                key={label}
                className={`week-dot ${active ? 'active' : ''} ${isToday ? 'today' : ''} ${future ? 'future' : ''}`.trim()}
              >
                <i>{active ? <Check size={18} strokeWidth={3} /> : null}</i>
                <span>{label}</span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="consistency-foot">
        {consistency.weeks_streak > 0 ? (
          <span>
            <strong>{pluralize(consistency.weeks_streak, 'week')}</strong> on target in a row
          </span>
        ) : null}
        <span>
          <strong>{pluralize(consistency.days_remaining, 'day')}</strong> left this week
        </span>
      </div>
    </section>
  )
}
