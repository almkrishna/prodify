export function formatHours(value: number): string {
  if (!Number.isFinite(value)) return '0h'
  const rounded = Math.round(value * 10) / 10
  return `${rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)}h`
}

export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes))
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60

  if (hours === 0) return `${remaining}m`
  if (remaining === 0) return `${hours}h`
  return `${hours}h ${remaining}m`
}

export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** "HH:MM:SS" or "HH:MM" from the API -> "HH:MM". */
export function formatTime(value: string): string {
  return value.slice(0, 5)
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function toClockTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function formatDateLabel(isoDate: string, options?: Intl.DateTimeFormatOptions): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return isoDate
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString(undefined, options ?? { month: 'short', day: 'numeric' })
}

export function relativeDay(isoDate: string, today = new Date()): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return isoDate
  const target = new Date(year, month - 1, day)
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const diffDays = Math.round((base.getTime() - target.getTime()) / 86_400_000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7 && diffDays > 0) return `${diffDays} days ago`
  return formatDateLabel(isoDate)
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null
  return Math.round(((current - previous) / previous) * 100)
}

export type SessionWindow = {
  activity_date: string
  start_time: string
  end_time: string
}

/**
 * Turn a start/end pair into one activity record. Activities cannot cross midnight,
 * so a session that does is logged on the day it started and truncated at 23:59.
 */
export function sessionWindow(start: Date, end: Date): SessionWindow {
  const startDate = toIsoDate(start)
  const endDate = toIsoDate(end)
  if (startDate === endDate) {
    return { activity_date: startDate, start_time: toClockTime(start), end_time: toClockTime(end) }
  }
  const startClock = toClockTime(start)
  return {
    activity_date: startDate,
    start_time: startClock === '23:59' ? '23:58' : startClock,
    end_time: '23:59',
  }
}
