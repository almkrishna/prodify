import { describe, expect, it } from 'vitest'

import {
  formatClock,
  formatDuration,
  formatHoursAsDuration,
  minutesBetween,
  percentChange,
  pluralize,
  relativeDay,
  sessionWindow,
  toClockTime,
  toIsoDate,
} from './format'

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
    expect(relativeDay('2026-08-02', today)).not.toContain('2026')
    expect(relativeDay('2025-12-30', today)).toContain('2025')
  })
})

describe('small helpers', () => {
  it('turn decimal hours into a duration', () => {
    expect(formatHoursAsDuration(1.25)).toBe('1h 15m')
    expect(formatHoursAsDuration(0.42)).toBe('25m')
    expect(formatHoursAsDuration(Number.NaN)).toBe('0m')
  })
  it('pluralize', () => {
    expect(pluralize(1, 'day')).toBe('1 day')
    expect(pluralize(0, 'day')).toBe('0 days')
    expect(pluralize(2, 'push', 'pushes')).toBe('2 pushes')
  })
  it('measure the time between two clock times', () => {
    expect(minutesBetween('09:15', '10:00')).toBe(45)
    expect(minutesBetween('10:00', '09:00')).toBe(-60)
    expect(minutesBetween('', '09:00')).toBeNaN()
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
