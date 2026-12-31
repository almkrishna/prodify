import { Pause, Play, Square } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'

import { formatClock, sessionWindow } from '../../../shared/lib/format'
import type { ActivityDefaults, ActivityDraft, ActivityType } from '../types/activity'

const STORAGE_KEY = 'prodify.timer.v1'

type TimerState = {
  activityType: ActivityType
  name: string
  subject: string
  startedAt: number // epoch ms
  pausedAt: number | null
  pausedTotal: number // ms spent paused
}

type SessionTimerProps = {
  defaults: ActivityDefaults[]
  onFinish: (draft: ActivityDraft) => void
}

function readTimer(): TimerState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as TimerState
    if (typeof parsed.startedAt !== 'number') return null
    return parsed
  } catch {
    return null
  }
}

function writeTimer(state: TimerState | null) {
  try {
    if (state) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } else {
      window.localStorage.removeItem(STORAGE_KEY)
    }
  } catch {
    // Storage can be unavailable (private mode). The timer still works for the session.
  }
}

function elapsedMs(state: TimerState, now: number) {
  const end = state.pausedAt ?? now
  return Math.max(0, end - state.startedAt - state.pausedTotal)
}

export function SessionTimer({ defaults, onFinish }: SessionTimerProps) {
  const [timer, setTimer] = useState<TimerState | null>(() => readTimer())
  const [now, setNow] = useState(() => Date.now())
  const [activityType, setActivityType] = useState<ActivityType>('Study')
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')

  const defaultsByType = useMemo(
    () => Object.fromEntries(defaults.map((item) => [item.activity_type, item])),
    [defaults],
  )

  // Prefill from the last session of the chosen type whenever the user has not typed anything.
  useEffect(() => {
    const preset = defaultsByType[activityType]
    if (!preset) return
    setName((current) => (current ? current : preset.activity_name))
    setSubject((current) => (current ? current : (preset.subject ?? '')))
  }, [activityType, defaultsByType])

  useEffect(() => {
    if (!timer || timer.pausedAt !== null) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [timer])

  useEffect(() => {
    writeTimer(timer)
  }, [timer])

  const elapsed = timer ? elapsedMs(timer, now) : 0
  const isRunning = timer !== null && timer.pausedAt === null

  function start() {
    const trimmed = name.trim()
    setTimer({
      activityType,
      name: trimmed || (activityType === 'Study' ? 'Study session' : 'Coding session'),
      subject: subject.trim(),
      startedAt: Date.now(),
      pausedAt: null,
      pausedTotal: 0,
    })
    setNow(Date.now())
  }

  function togglePause() {
    if (!timer) return
    const current = Date.now()
    if (timer.pausedAt === null) {
      setTimer({ ...timer, pausedAt: current })
    } else {
      setTimer({
        ...timer,
        pausedAt: null,
        pausedTotal: timer.pausedTotal + (current - timer.pausedAt),
      })
    }
    setNow(current)
  }

  function stop() {
    if (!timer) return
    const end = new Date()
    const totalMs = elapsedMs(timer, end.getTime())
    const minutes = Math.max(1, Math.round(totalMs / 60_000))
    const start = new Date(end.getTime() - minutes * 60_000)
    const draft: ActivityDraft = {
      activity_type: timer.activityType,
      activity_name: timer.name,
      subject: timer.subject || null,
      ...sessionWindow(start, end),
    }
    setTimer(null)
    onFinish(draft)
  }

  function discard() {
    setTimer(null)
  }

  return (
    <section className="timer-card" aria-label="Session timer">
      <div className="timer-display">
        <div>
          <p className="eyebrow">Focus timer</p>
          <div className={`timer-clock ${isRunning ? 'running' : ''}`.trim()} aria-live="off">
            {formatClock(elapsed / 1000)}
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
              <span>Start when you begin. Stop when you finish. Prodify fills in the times.</span>
            )}
          </div>
        </div>

        <div className="chip-row">
          {timer ? (
            <>
              <button type="button" className="btn-secondary" onClick={togglePause}>
                {isRunning ? <Pause size={16} /> : <Play size={16} />}
                {isRunning ? 'Pause' : 'Resume'}
              </button>
              <button type="button" className="btn-primary" onClick={stop}>
                <Square size={16} />
                Stop and log
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={discard}>
                Discard
              </button>
            </>
          ) : (
            <button type="button" className="btn-primary" onClick={start}>
              <Play size={16} />
              Start session
            </button>
          )}
        </div>
      </div>

      {!timer ? (
        <div className="timer-fields form">
          <div className="chip-row" role="radiogroup" aria-label="Session type">
            {(['Study', 'Coding'] as ActivityType[]).map((type) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={activityType === type}
                className={`chip chip-${type.toLowerCase()} ${activityType === type ? 'active' : ''}`.trim()}
                onClick={() => {
                  setActivityType(type)
                  const preset = defaultsByType[type]
                  setName(preset?.activity_name ?? '')
                  setSubject(preset?.subject ?? '')
                }}
              >
                {type}
              </button>
            ))}
          </div>
          <label>
            What are you working on?
            <input
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={activityType === 'Study' ? 'SQL practice' : 'LeetCode arrays'}
              maxLength={255}
            />
          </label>
          <label>
            Subject <span className="field-hint">optional</span>
            <input
              className="input"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="SQL"
              maxLength={100}
            />
          </label>
        </div>
      ) : null}
    </section>
  )
}
