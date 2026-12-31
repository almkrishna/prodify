import { describe, expect, it } from 'vitest'

import type { HeatmapPoint } from '../types/analytics'
import { bucketLabels, foldTail, toCalendarWeeks } from './buckets'

function days(from: string, count: number): HeatmapPoint[] {
  return Array.from({ length: count }, (_, index) => ({
    activity_date: new Date(Date.parse(from) + index * 86_400_000).toISOString().slice(0, 10),
    total_minutes: index,
    level: 0,
  }))
}

describe('toCalendarWeeks', () => {
  it('starts weeks on Monday and pads both ends', () => {
    const weeks = toCalendarWeeks(days('2026-01-01', 6)) // 2026-01-01 is a Thursday
    expect(weeks).toHaveLength(2)
    expect(weeks[0]?.days.map((day) => day?.activity_date.slice(-2) ?? null)).toEqual([
      null,
      null,
      null,
      '01',
      '02',
      '03',
      '04',
    ])
    expect(weeks[1]?.days.filter(Boolean)).toHaveLength(2)
  })
  it('labels each month once, above the week holding its first day', () => {
    const weeks = toCalendarWeeks(days('2026-01-01', 59)) // January and February
    const labelled = weeks.filter((week) => week.month !== null)
    expect(labelled).toHaveLength(2)
    expect(labelled[1]?.days.some((day) => day?.activity_date === '2026-02-01')).toBe(true)
  })
  it('handles an empty period', () => {
    expect(toCalendarWeeks([])).toEqual([])
  })
})

describe('bucketLabels', () => {
  it('names the bucket size in the tooltip', () => {
    expect(bucketLabels('2026-03-02', 'week').title).toMatch(/^Week of /)
    expect(bucketLabels('2026-03-01', 'month').title).toContain('2026')
  })
})

describe('foldTail', () => {
  const items = [5, 4, 3, 2, 1].map((minutes) => ({ name: `s${minutes}`, minutes }))
  const fold = (rest: typeof items, minutes: number) => ({ name: `${rest.length} more`, minutes })

  it('sums everything past the limit', () => {
    expect(foldTail(items, 3, fold)).toEqual([
      { name: 's5', minutes: 5 },
      { name: 's4', minutes: 4 },
      { name: '3 more', minutes: 6 },
    ])
  })
  it('leaves short lists alone', () => {
    expect(foldTail(items, 5, fold)).toBe(items)
  })
})
