import { useCallback, useMemo, useSyncExternalStore } from 'react'

import { useAuth } from '../auth/context/useAuth'
import { EMPTY_TIMER, elapsedMs, parseTimerState, type TimerState } from './timer'

// One store for the page, the header indicator and other tabs. Kept per account, so a
// second person on this browser never sees somebody else's running session.
const cache = new Map<string, { raw: string | null; state: TimerState }>()
const listeners = new Set<() => void>()

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return cache.get(key)?.raw ?? null // storage blocked: keep working in memory
  }
}

function read(key: string): TimerState {
  const raw = readRaw(key)
  const cached = cache.get(key)
  if (cached && cached.raw === raw) return cached.state
  const state = parseTimerState(raw)
  cache.set(key, { raw, state })
  return state
}

function write(key: string, state: TimerState) {
  const raw = state.timer || state.draft ? JSON.stringify(state) : null
  cache.set(key, { raw, state })
  try {
    if (raw) window.localStorage.setItem(key, raw)
    else window.localStorage.removeItem(key)
  } catch {
    // Storage can be unavailable (private mode). The timer still works until a reload.
  }
  listeners.forEach((notify) => notify())
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  window.addEventListener('storage', notify)
  return () => {
    listeners.delete(notify)
    window.removeEventListener('storage', notify)
  }
}

export function useTimer() {
  const { user } = useAuth()
  const key = `prodify.timer.v2.${user?.id ?? 'guest'}`
  const state = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY_TIMER,
  )
  const update = useCallback(
    (changes: Partial<TimerState>) => write(key, { ...read(key), ...changes }),
    [key],
  )
  return useMemo(() => ({ ...state, update }), [state, update])
}

const wholeSeconds = () => Math.floor(Date.now() / 1000)

function subscribeToClock(notify: () => void) {
  const id = window.setInterval(notify, 500) // twice a second, so none is skipped
  return () => window.clearInterval(id)
}

const subscribeToNothing = () => () => {}

/** Seconds on the clock, ticking while the timer runs. */
export function useElapsedSeconds(timer: TimerState['timer']): number {
  const isRunning = timer !== null && timer.pausedAt === null
  const now = useSyncExternalStore(isRunning ? subscribeToClock : subscribeToNothing, wholeSeconds)
  return timer ? elapsedMs(timer, now * 1000) / 1000 : 0
}
