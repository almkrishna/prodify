import { describe, expect, it } from 'vitest'

import { elapsedMs, parseTimerState, startTimer, togglePause, toSessionDraft } from './timer'

const MINUTE = 60_000
const start = new Date(2026, 9, 18, 9, 0).getTime()
const running = startTimer({ activityType: 'Study', name: ' SQL ', subject: '' }, start)

describe('timer', () => {
  it('falls back to a default name', () => {
    expect(running.name).toBe('SQL')
    expect(startTimer({ ...running, name: ' ' }, start).name).toBe('Study session')
  })

  it('does not count paused time', () => {
    const paused = togglePause(running, start + 10 * MINUTE)
    expect(elapsedMs(paused, start + 60 * MINUTE)).toBe(10 * MINUTE)
    const resumed = togglePause(paused, start + 30 * MINUTE)
    expect(elapsedMs(resumed, start + 45 * MINUTE)).toBe(25 * MINUTE)
  })

  it('logs a session that ends now', () => {
    expect(toSessionDraft(running, start + 25 * MINUTE)).toMatchObject({
      activity_name: 'SQL',
      subject: null,
      activity_date: '2026-10-18',
      start_time: '09:00',
      end_time: '09:25',
    })
  })

  it('ends a paused session when it was paused, not when Stop was pressed', () => {
    const paused = togglePause(running, start + 20 * MINUTE)
    expect(toSessionDraft(paused, start + 300 * MINUTE)).toMatchObject({
      start_time: '09:00',
      end_time: '09:20',
    })
  })

  it('ignores damaged storage', () => {
    expect(parseTimerState('{oops')).toEqual({ timer: null, draft: null })
    expect(parseTimerState('null')).toEqual({ timer: null, draft: null })
    expect(parseTimerState('{"timer":{"name":"x"}}')).toEqual({ timer: null, draft: null })
    expect(parseTimerState(JSON.stringify({ timer: running })).timer).toEqual(running)
  })
})
