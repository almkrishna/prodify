import { Pause, Play, Square } from 'lucide-react'

import { ChipGroup } from '../../../shared/components/ChipGroup'
import { Suggestions } from '../../../shared/components/Suggestions'
import { useToast } from '../../../shared/components/toastContext'
import { formatClock } from '../../../shared/lib/format'
import { elapsedMs, startTimer, togglePause, toSessionDraft } from '../../timer/timer'
import { useElapsedSeconds, useTimer } from '../../timer/useTimer'
import { useSessionFields } from '../hooks/useSessionFields'
import { useVocabulary } from '../hooks/useVocabulary'
import type { ActivityDefaults } from '../types/activity'
import { TYPE_OPTIONS } from './typeOptions'

const WORTH_AN_UNDO_MS = 60_000

export function SessionTimer({ defaults }: { defaults: ActivityDefaults[] }) {
  const { timer, update } = useTimer()
  const elapsed = useElapsedSeconds(timer)
  const showToast = useToast()
  const { subjects } = useVocabulary()
  const session = useSessionFields(defaults)
  const { activityType, name, subject } = session
  const isRunning = timer !== null && timer.pausedAt === null

  function stop() {
    if (!timer) return
    // Kept in the timer store until it is saved, so a reload cannot lose the session.
    update({ timer: null, draft: toSessionDraft(timer, Date.now()) })
    session.reset()
  }

  function discard() {
    if (!timer) return
    const discarded = timer
    update({ timer: null })
    if (elapsedMs(discarded, Date.now()) >= WORTH_AN_UNDO_MS) {
      showToast('Timer discarded.', {
        action: { label: 'Undo', onClick: () => update({ timer: discarded }) },
      })
    }
  }

  return (
    <section className={`timer-card ${isRunning ? 'running' : ''}`.trim()} aria-label="Focus timer">
      <div className="timer-display">
        <div>
          <p className="eyebrow">Focus timer</p>
          <div className="timer-clock" role="timer">
            {formatClock(elapsed)}
          </div>
          <div className="timer-meta">
            {timer ? (
              <>
                {isRunning ? <span className="live-dot" aria-hidden="true" /> : null}
                <span>
                  {isRunning ? 'Recording' : 'Paused'} · {timer.activityType} · {timer.name}
                </span>
              </>
            ) : (
              <span>Start when you begin, stop when you finish. Prodify fills in the times.</span>
            )}
          </div>
        </div>

        <div className="chip-row">
          {timer ? (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => update({ timer: togglePause(timer, Date.now()) })}
              >
                {isRunning ? <Pause size={16} /> : <Play size={16} />}
                {isRunning ? 'Pause' : 'Resume'}
              </button>
              <button type="button" className="btn-primary" onClick={stop}>
                <Square size={16} />
                Stop and log
              </button>
              <button type="button" className="btn-ghost" onClick={discard}>
                Discard
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={() =>
                update({ timer: startTimer({ activityType, name, subject }, Date.now()) })
              }
            >
              <Play size={16} />
              Start session
            </button>
          )}
        </div>
      </div>

      {!timer ? (
        <div className="timer-fields form">
          <ChipGroup
            label="Session type"
            options={TYPE_OPTIONS}
            value={activityType}
            onChange={session.setActivityType}
          />
          <label>
            What are you working on?
            <input
              value={name}
              onFocus={session.keep}
              onChange={(event) => session.setName(event.target.value)}
              placeholder={activityType === 'Study' ? 'SQL practice' : 'LeetCode arrays'}
              maxLength={255}
            />
          </label>
          <label>
            Subject (optional)
            <input
              value={subject}
              onFocus={session.keep}
              onChange={(event) => session.setSubject(event.target.value)}
              list="timer-subjects"
              placeholder="SQL"
              maxLength={100}
            />
            <Suggestions id="timer-subjects" values={subjects} />
          </label>
        </div>
      ) : null}
    </section>
  )
}
