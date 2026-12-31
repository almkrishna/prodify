import { sessionWindow } from '../../shared/lib/format'
import type { ActivityDraft, ActivityType } from '../activities/types/activity'

export type RunningTimer = {
  activityType: ActivityType
  name: string
  subject: string
  startedAt: number // epoch ms
  pausedAt: number | null
  pausedTotal: number // ms spent paused
}

/** The clock, plus a stopped session that has not been saved or discarded yet. */
export type TimerState = {
  timer: RunningTimer | null
  draft: ActivityDraft | null
}

export const EMPTY_TIMER: TimerState = { timer: null, draft: null }

export function defaultSessionName(type: ActivityType): string {
  return type === 'Study' ? 'Study session' : 'Coding session'
}

export function startTimer(
  details: { activityType: ActivityType; name: string; subject: string },
  now: number,
): RunningTimer {
  return {
    activityType: details.activityType,
    name: details.name.trim() || defaultSessionName(details.activityType),
    subject: details.subject.trim(),
    startedAt: now,
    pausedAt: null,
    pausedTotal: 0,
  }
}

export function elapsedMs(timer: RunningTimer, now: number): number {
  return Math.max(0, (timer.pausedAt ?? now) - timer.startedAt - timer.pausedTotal)
}

export function togglePause(timer: RunningTimer, now: number): RunningTimer {
  return timer.pausedAt === null
    ? { ...timer, pausedAt: now }
    : { ...timer, pausedAt: null, pausedTotal: timer.pausedTotal + (now - timer.pausedAt) }
}

/** Turns the timer into a session that ends when work stopped, without the paused time. */
export function toSessionDraft(timer: RunningTimer, now: number): ActivityDraft {
  const end = timer.pausedAt ?? now
  const minutes = Math.max(1, Math.round(elapsedMs(timer, now) / 60_000))
  return {
    activity_type: timer.activityType,
    activity_name: timer.name,
    subject: timer.subject || null,
    ...sessionWindow(new Date(end - minutes * 60_000), new Date(end)),
  }
}

/** Reads stored state defensively: it may come from an older version. */
export function parseTimerState(raw: string | null): TimerState {
  if (!raw) return EMPTY_TIMER
  try {
    const stored = JSON.parse(raw) as Partial<TimerState> | null
    const timer = stored?.timer
    return {
      timer: timer && typeof timer.startedAt === 'number' ? timer : null,
      draft: stored?.draft ?? null,
    }
  } catch {
    return EMPTY_TIMER
  }
}
