import type { HeatmapPoint } from '../../analytics/types/analytics'
import type { ConsistencySummary } from '../../dashboard/types/dashboard'
import { toIsoDate } from '../../../shared/lib/format'

// Made-up numbers for the product preview on the landing page, which says so next to them.

const DAY_MS = 86_400_000
const DAYS_SHOWN = 364

/** Minutes per weekday, Monday first; varied per week so the year does not look stamped. */
const WEEK_PATTERN = [55, 80, 35, 95, 20, 130, 0]

function levelFor(minutes: number) {
  if (minutes === 0) return 0
  if (minutes < 30) return 1
  if (minutes < 60) return 2
  return minutes < 120 ? 3 : 4
}

export function sampleHeatmap(today: Date): HeatmapPoint[] {
  const noon = new Date(today).setHours(12, 0, 0, 0)
  return Array.from({ length: DAYS_SHOWN }, (_, index) => {
    const date = new Date(noon - (DAYS_SHOWN - 1 - index) * DAY_MS)
    const weekday = (date.getDay() + 6) % 7
    const wave = (index * 37 + weekday * 11) % 100
    const momentum = 0.35 + (index / DAYS_SHOWN) * 0.75
    const rested = wave < 38 - momentum * 20
    const minutes = rested ? 0 : Math.round((WEEK_PATTERN[weekday] ?? 0) * momentum + wave / 4)
    return { activity_date: toIsoDate(date), total_minutes: minutes, level: levelFor(minutes) }
  })
}

/** A Friday with four of five days done, whatever today is. */
export const sampleConsistency: ConsistencySummary = {
  week_start: '2026-01-05',
  week_end: '2026-01-11',
  target_days: 5,
  days_active: 4,
  days_remaining: 3,
  status: 'on_track',
  weeks_streak: 3,
  active_weekdays: [0, 1, 3, 4],
}
export const sampleToday = '2026-01-09'

export const sampleSubjects = [
  { name: 'SQL', minutes: 540, percentage: 44 },
  { name: 'System design', minutes: 380, percentage: 31 },
  { name: 'Statistics', minutes: 310, percentage: 25 },
]
