import { Link } from 'react-router-dom'

import { formatDuration } from '../../../shared/lib/format'
import { foldTail } from '../lib/buckets'

export type RankedItem = {
  name: string
  minutes: number
  percentage: number
  detail?: string
  /** Opens the sessions behind the bar. */
  to?: string
}

const MAX_ROWS = 7

function foldItems(rest: RankedItem[], minutes: number): RankedItem {
  return {
    name: `${rest.length} more`,
    minutes,
    percentage: rest.reduce((total, item) => total + item.percentage, 0),
  }
}

/** Ranked bars read faster than a pie, and the numbers are right there. */
export function RankedBars({ items, color }: { items: RankedItem[]; color: string }) {
  const rows = foldTail(items, MAX_ROWS, foldItems)
  const longest = Math.max(...rows.map((row) => row.minutes), 1)

  return (
    <ol className="ranked-bars">
      {rows.map((row) => (
        <li key={row.name}>
          <span className="ranked-name">
            {row.to ? <Link to={row.to}>{row.name}</Link> : row.name}
            {row.detail ? <small>{row.detail}</small> : null}
          </span>
          <span className="ranked-value">
            {formatDuration(row.minutes)} <small>{Math.round(row.percentage)}%</small>
          </span>
          <span className="ranked-track" aria-hidden="true">
            <i style={{ width: `${(row.minutes / longest) * 100}%`, background: color }} />
          </span>
        </li>
      ))}
    </ol>
  )
}
