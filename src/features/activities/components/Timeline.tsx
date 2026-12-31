import { Lightbulb, Pencil, Trash2 } from 'lucide-react'

import {
  formatDateLabel,
  formatDuration,
  formatTime,
  pluralize,
  relativeDay,
} from '../../../shared/lib/format'
import type { Activity } from '../types/activity'
import { CodingDetailsCard } from './CodingDetailsCard'

type TimelineProps = {
  activities: Activity[]
  isDeleting: boolean
  onEdit: (activity: Activity) => void
  onDelete: (activity: Activity) => void
}

function groupByDay(activities: Activity[]): [string, Activity[]][] {
  const days = new Map<string, Activity[]>()
  for (const activity of activities) {
    days.set(activity.activity_date, [...(days.get(activity.activity_date) ?? []), activity])
  }
  return [...days]
}

function TimelineItem({
  activity,
  isDeleting,
  onEdit,
  onDelete,
}: Omit<TimelineProps, 'activities'> & { activity: Activity }) {
  const type = activity.activity_type.toLowerCase()
  const facts = [
    { label: 'Subject', value: activity.subject },
    { label: 'Topic', value: activity.topic },
    { label: 'Focus', value: activity.focus_rating ? `${activity.focus_rating} of 5` : null },
    { label: 'Difficulty', value: activity.difficulty ? `${activity.difficulty} of 5` : null },
  ].filter((fact) => fact.value)

  return (
    <article className={`timeline-item ${type}`}>
      <div className="timeline-time">
        <strong>{formatDuration(activity.duration_minutes)}</strong>
        <span>
          {formatTime(activity.start_time)}–{formatTime(activity.end_time)}
        </span>
      </div>

      <div className="timeline-content">
        <div className="timeline-title-row">
          <div>
            <span className={`pill ${type}`}>
              {activity.activity_type}
              {activity.source !== 'manual' ? ` · ${activity.source}` : ''}
            </span>
            <h3>{activity.activity_name}</h3>
          </div>
          <div className="timeline-actions">
            <button
              type="button"
              className="icon-button"
              aria-label={`Edit ${activity.activity_name}`}
              onClick={() => onEdit(activity)}
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              className="icon-button danger"
              aria-label={`Delete ${activity.activity_name}`}
              disabled={isDeleting}
              onClick={() => onDelete(activity)}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {facts.length ? (
          <dl className="activity-meta">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {activity.takeaway ? (
          <p className="takeaway">
            <Lightbulb size={16} aria-hidden="true" />
            {activity.takeaway}
          </p>
        ) : null}

        {activity.notes ? <p className="activity-notes">{activity.notes}</p> : null}

        {activity.activity_type === 'Coding' ? <CodingDetailsCard activity={activity} /> : null}
      </div>
    </article>
  )
}

export function Timeline({ activities, ...actions }: TimelineProps) {
  return groupByDay(activities).map(([day, sessions]) => {
    const relative = relativeDay(day)
    const date = formatDateLabel(day, { weekday: 'long', month: 'long', day: 'numeric' })
    return (
      <section className="timeline-day" key={day}>
        <h3 className="timeline-day-heading">
          <span>{/^(Today|Yesterday)$/.test(relative) ? `${relative}, ${date}` : date}</span>
          <span>{pluralize(sessions.length, 'session')}</span>
        </h3>
        {sessions.map((activity) => (
          <TimelineItem key={activity.id} activity={activity} {...actions} />
        ))}
      </section>
    )
  })
}
