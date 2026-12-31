import { Zap } from 'lucide-react'
import type { FormEvent } from 'react'
import { useState } from 'react'

import { ChipGroup } from '../../../shared/components/ChipGroup'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import { Suggestions } from '../../../shared/components/Suggestions'
import { sessionWindow } from '../../../shared/lib/format'
import { emptyToNull } from '../../../shared/lib/text'
import { defaultSessionName } from '../../timer/timer'
import { useSessionFields } from '../hooks/useSessionFields'
import { useVocabulary } from '../hooks/useVocabulary'
import type { ActivityDefaults, ActivityPayload } from '../types/activity'
import { TYPE_OPTIONS } from './typeOptions'

const DURATIONS = [15, 25, 45, 60, 90].map((minutes) => ({
  value: minutes,
  label: `${minutes} min`,
}))

type QuickLogFormProps = {
  defaults: ActivityDefaults[]
  isSubmitting: boolean
  error: string | null
  /** Resolves to whether the session was saved; the caller reports any error. */
  onSubmit: (payload: ActivityPayload) => Promise<boolean>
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
  const { subjects } = useVocabulary()
  const session = useSessionFields(defaults)
  const { activityType, name, subject } = session
  const [takeaway, setTakeaway] = useState('')
  const [duration, setDuration] = useState(25)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const end = new Date()
    const isSaved = await onSubmit({
      activity_type: activityType,
      activity_name: name.trim() || defaultSessionName(activityType),
      subject: emptyToNull(subject),
      takeaway: emptyToNull(takeaway),
      ...sessionWindow(new Date(end.getTime() - duration * 60_000), end),
    })
    if (isSaved) {
      setTakeaway('')
      session.reset()
    }
  }

  return (
    <form className="form" onSubmit={(event) => void handleSubmit(event)} aria-label="Quick log">
      <SectionHeading
        icon={Zap}
        title="Quick log"
        description="Just finished something? Log it ending now."
        action={
          <button type="button" className="btn-ghost btn-sm" onClick={onOpenFullForm}>
            Full form
          </button>
        }
      />

      <ChipGroup
        label="Type"
        options={TYPE_OPTIONS}
        value={activityType}
        onChange={session.setActivityType}
      />

      <div className="form-grid">
        <label>
          What did you do?
          <input
            value={name}
            maxLength={255}
            onFocus={session.keep}
            onChange={(event) => session.setName(event.target.value)}
            placeholder={activityType === 'Study' ? 'SQL practice' : 'LeetCode arrays'}
          />
        </label>
        <label>
          Subject (optional)
          <input
            value={subject}
            maxLength={100}
            list="quick-subjects"
            onFocus={session.keep}
            onChange={(event) => session.setSubject(event.target.value)}
            placeholder="SQL"
          />
          <Suggestions id="quick-subjects" values={subjects} />
        </label>
      </div>

      <div className="field">
        Duration
        <ChipGroup label="Duration" options={DURATIONS} value={duration} onChange={setDuration} />
      </div>

      <label>
        One thing you learned
        <span className="field-hint">Optional. Prodify asks you about it later.</span>
        <input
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
          {isSubmitting ? 'Logging…' : `Log ${duration} minutes`}
        </button>
      </div>
    </form>
  )
}
