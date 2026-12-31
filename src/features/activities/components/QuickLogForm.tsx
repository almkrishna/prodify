import { Zap } from 'lucide-react'
import { useEffect, useState } from 'react'

import { sessionWindow } from '../../../shared/lib/format'
import type { ActivityDefaults, ActivityPayload, ActivityType } from '../types/activity'

const DURATIONS = [15, 25, 45, 60, 90]

type QuickLogFormProps = {
  defaults: ActivityDefaults[]
  isSubmitting: boolean
  error: string | null
  onSubmit: (payload: ActivityPayload) => Promise<void>
  onOpenFullForm: () => void
}

/** Two required fields and a duration chip: a session is logged in under ten seconds. */
export function QuickLogForm({
  defaults,
  isSubmitting,
  error,
  onSubmit,
  onOpenFullForm,
}: QuickLogFormProps) {
  const [activityType, setActivityType] = useState<ActivityType>('Study')
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [takeaway, setTakeaway] = useState('')
  const [duration, setDuration] = useState(25)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (touched) return
    const preset = defaults.find((item) => item.activity_type === activityType)
    setName(preset?.activity_name ?? '')
    setSubject(preset?.subject ?? '')
  }, [activityType, defaults, touched])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const end = new Date()
    const start = new Date(end.getTime() - duration * 60_000)
    const trimmed = name.trim()
    await onSubmit({
      activity_type: activityType,
      activity_name: trimmed || (activityType === 'Study' ? 'Study session' : 'Coding session'),
      subject: subject.trim() || null,
      takeaway: takeaway.trim() || null,
      ...sessionWindow(start, end),
    })
    setTakeaway('')
    setTouched(false)
  }

  return (
    <form className="form" onSubmit={handleSubmit} aria-label="Quick log">
      <div className="section-heading" style={{ marginBottom: 0 }}>
        <div>
          <h2>
            <Zap size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} aria-hidden="true" />
            Quick log
          </h2>
          <p>Just finished something? Log it ending now.</p>
        </div>
        <button type="button" className="btn-ghost btn-sm" onClick={onOpenFullForm}>
          Full form
        </button>
      </div>

      <div className="chip-row" role="radiogroup" aria-label="Type">
        {(['Study', 'Coding'] as ActivityType[]).map((type) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={activityType === type}
            className={`chip chip-${type.toLowerCase()} ${activityType === type ? 'active' : ''}`.trim()}
            onClick={() => {
              setActivityType(type)
              setTouched(false)
            }}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="form-grid">
        <label>
          What did you do?
          <input
            className="input"
            value={name}
            maxLength={255}
            onChange={(event) => {
              setTouched(true)
              setName(event.target.value)
            }}
            placeholder={activityType === 'Study' ? 'SQL practice' : 'LeetCode arrays'}
          />
        </label>
        <label>
          Subject <span className="field-hint">optional</span>
          <input
            className="input"
            value={subject}
            maxLength={100}
            onChange={(event) => {
              setTouched(true)
              setSubject(event.target.value)
            }}
            placeholder="SQL"
          />
        </label>
      </div>

      <div className="field">
        Duration
        <div className="quick-log-durations" role="radiogroup" aria-label="Duration">
          {DURATIONS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              role="radio"
              aria-checked={duration === minutes}
              className={`chip ${duration === minutes ? 'active' : ''}`.trim()}
              onClick={() => setDuration(minutes)}
            >
              {minutes} min
            </button>
          ))}
        </div>
      </div>

      <label>
        One thing you learned <span className="field-hint">optional, used for recall checks</span>
        <input
          className="input"
          value={takeaway}
          maxLength={500}
          onChange={(event) => setTakeaway(event.target.value)}
          placeholder="e.g. Use EXPLAIN before adding an index"
        />
      </label>

      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="form-actions">
        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Logging...' : `Log ${duration} minutes`}
        </button>
      </div>
    </form>
  )
}
