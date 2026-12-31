import { formatDateLabel } from '../../../shared/lib/format'
import type { Granularity, HeatmapPoint } from '../types/analytics'

/** Short axis label and full tooltip title for the bucket that starts on `date`. */
export function bucketLabels(
  date: string,
  granularity: Granularity,
): { label: string; title: string } {
  if (granularity === 'month') {
    return {
      label: formatDateLabel(date, { month: 'short', year: '2-digit' }),
      title: formatDateLabel(date, { month: 'long', year: 'numeric' }),
    }
  }
  const label = formatDateLabel(date, { month: 'short', day: 'numeric' })
  return granularity === 'week'
    ? { label, title: `Week of ${label}` }
    : {
        label,
        title: formatDateLabel(date, { weekday: 'long', month: 'short', day: 'numeric' }),
      }
}

export type HeatmapWeek = {
  /** Monday to Sunday; null outside the period. */
  days: (HeatmapPoint | null)[]
  /** Set on the first week of each month. */
  month: string | null
}

/** Arranges days into Monday-first weeks for a calendar grid. */
export function toCalendarWeeks(points: HeatmapPoint[]): HeatmapWeek[] {
  const first = points[0]
  if (!first) return []

  const [year, month, day] = first.activity_date.split('-').map(Number)
  const weekday = (new Date(year ?? 0, (month ?? 1) - 1, day).getDay() + 6) % 7
  const cells: (HeatmapPoint | null)[] = [...Array<null>(weekday).fill(null), ...points]

  const weeks: HeatmapWeek[] = []
  let lastMonth = ''
  for (let index = 0; index < cells.length; index += 7) {
    const days = cells.slice(index, index + 7)
    while (days.length < 7) days.push(null)
    // A month is labelled above the week that contains its first day.
    const opening = days.find((cell) => cell?.activity_date.endsWith('-01')) ?? days.find(Boolean)
    const monthKey = opening?.activity_date.slice(0, 7) ?? ''
    weeks.push({
      days,
      month:
        monthKey !== lastMonth && opening
          ? formatDateLabel(opening.activity_date, { month: 'short' })
          : null,
    })
    lastMonth = monthKey
  }
  return weeks
}

/** Keeps the biggest entries and sums the rest, so a long tail stays readable. */
export function foldTail<TItem extends { minutes: number }>(
  items: TItem[],
  limit: number,
  fold: (rest: TItem[], minutes: number) => TItem,
): TItem[] {
  if (items.length <= limit) return items
  const rest = items.slice(limit - 1)
  const minutes = rest.reduce((total, item) => total + item.minutes, 0)
  return [...items.slice(0, limit - 1), fold(rest, minutes)]
}
