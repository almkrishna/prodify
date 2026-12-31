import { Timer } from 'lucide-react'
import { Link } from 'react-router-dom'

import { formatClock } from '../../shared/lib/format'
import { useElapsedSeconds, useTimer } from './useTimer'

/** Shows the running clock in the header, so a session is not forgotten on another page. */
export function TimerIndicator() {
  const { timer, draft } = useTimer()
  const elapsed = useElapsedSeconds(timer)

  if (timer) {
    const isPaused = timer.pausedAt !== null
    return (
      <Link
        to="/activities"
        className={`timer-pill ${isPaused ? 'paused' : ''}`.trim()}
        title={`${timer.name} (${isPaused ? 'paused' : 'running'})`}
      >
        <span className="live-dot" aria-hidden="true" />
        <span className="sr-only">{isPaused ? 'Paused timer' : 'Running timer'}</span>
        {formatClock(elapsed)}
      </Link>
    )
  }

  if (draft) {
    return (
      <Link to="/activities" className="timer-pill waiting" title={draft.activity_name}>
        <Timer size={14} aria-hidden="true" />
        Save session
      </Link>
    )
  }

  return null
}
