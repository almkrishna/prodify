import { describe, expect, it } from 'vitest'

import {
  formatClock,
  formatDuration,
  formatHours,
  percentChange,
  relativeDay,
  sessionWindow,
  toClockTime,
  toIsoDate,
} from './format'

describe('formatHours', () => {
  it('drops the decimal for whole hours', () => {
    expect(formatHours(2)).toBe('2h')
    expect(formatHours(0)).toBe('0h')
  })
  it('keeps one decimal otherwise', () => {
    expect(formatHours(1.25)).toBe('1.3h')
    expect(formatHours(0.5)).toBe('0.5h')
  })
  it('handles bad input', () => {
    expect(formatHours(Number.NaN)).toBe('0h')
  })
})

describe('formatDuration', () => {
  it('formats minutes, hours and mixed values', () => {
    expect(formatDuration(45)).toBe('45m')
    expect(formatDuration(120)).toBe('2h')
    expect(formatDuration(95)).toBe('1h 35m')
    expect(formatDuration(-5)).toBe('0m')
  })
})

describe('formatClock', () => {
  it('shows mm:ss under an hour and h:mm:ss above', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(65)).toBe('01:05')
    expect(formatClock(3725)).toBe('1:02:05')
  })
})

describe('date helpers', () => {
  it('produce zero-padded local values', () => {
    const date = new Date(2026, 0, 5, 9, 7)
    expect(toIsoDate(date)).toBe('2026-01-05')
    expect(toClockTime(date)).toBe('09:07')
  })
  it('describe relative days', () => {
    const today = new Date(2026, 9, 18)
    expect(relativeDay('2026-10-18', today)).toBe('Today')
    expect(relativeDay('2026-10-17', today)).toBe('Yesterday')
    expect(relativeDay('2026-10-15', today)).toBe('3 days ago')
  })
})

describe('percentChange', () => {
  it('handles zero baselines', () => {
    expect(percentChange(0, 0)).toBe(0)
    expect(percentChange(5, 0)).toBeNull()
    expect(percentChange(5, 10)).toBe(-50)
    expect(percentChange(15, 10)).toBe(50)
  })
})

describe('sessionWindow', () => {
  it('keeps same-day sessions as they are', () => {
    const start = new Date(2026, 9, 18, 22, 30)
    const end = new Date(2026, 9, 18, 23, 15)
    expect(sessionWindow(start, end)).toEqual({
      activity_date: '2026-10-18',
      start_time: '22:30',
      end_time: '23:15',
    })
  })
  it('clamps sessions that cross midnight to the start day', () => {
    const start = new Date(2026, 9, 18, 23, 50)
    const end = new Date(2026, 9, 19, 0, 5)
    expect(sessionWindow(start, end)).toEqual({
      activity_date: '2026-10-18',
      start_time: '23:50',
      end_time: '23:59',
    })
  })
  it('never produces an empty window at 23:59', () => {
    const start = new Date(2026, 9, 18, 23, 59, 30)
    const end = new Date(2026, 9, 19, 0, 1)
    expect(sessionWindow(start, end)).toEqual({
      activity_date: '2026-10-18',
      start_time: '23:58',
      end_time: '23:59',
    })
  })
})
