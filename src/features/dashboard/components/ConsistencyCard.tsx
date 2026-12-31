import { Link } from 'react-router-dom'

import type { ConsistencySummary } from '../types/dashboard'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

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
    description: (c) => {
      const needed = c.target_days - c.days_active
      return `${needed} more ${needed === 1 ? 'day' : 'days'} with ${c.days_remaining} left. A 20-minute session counts.`
    },
    color: 'var(--accent)',
  },
  at_risk: {
    title: 'Every remaining day counts',
    description: (c) =>
      `${c.target_days - c.days_active} more needed and ${c.days_remaining} ${c.days_remaining === 1 ? 'day' : 'days'} left. Keep sessions short so they happen.`,
    color: 'var(--warning)',
  },
  missed: {
    title: 'Next week starts clean',
    description: (c) =>
      `${c.days_active} of ${c.target_days} days this week. Busy weeks happen; the target resets on Monday.`,
    color: 'var(--accent-2)',
  },
}

export function ConsistencyCard({ consistency }: { consistency: ConsistencySummary }) {
  const copy = STATUS_COPY[consistency.status]
  const percent = Math.min(
    100,
    Math.round((consistency.days_active / consistency.target_days) * 100),
  )
  const todayIndex = (new Date().getDay() + 6) % 7

  return (
    <section className="consistency-card" aria-label="Weekly consistency">
      <div className="consistency-head">
        <div>
          <p className="eyebrow">This week</p>
          <h2>{copy.title}</h2>
          <p>{copy.description(consistency)}</p>
        </div>
        <Link className="btn-ghost btn-sm" to="/settings#consistency">
          Target: {consistency.target_days} days
        </Link>
      </div>

      <div className="consistency-body">
        <div
          className="ring"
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
                key={`${label}-${index}`}
                className={`week-dot ${active ? 'active' : ''} ${isToday ? 'today' : ''} ${future ? 'future' : ''}`.trim()}
              >
                <i />
                <span>{label}</span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="consistency-foot">
        <span>
          Weeks on target: <strong>{consistency.weeks_streak}</strong>
        </span>
        <span>
          Days left: <strong>{consistency.days_remaining}</strong>
        </span>
      </div>
    </section>
  )
}
