import type { PointerEvent } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { formatDateLabel, formatDuration, pluralize } from '../../../shared/lib/format'
import { toCalendarWeeks } from '../lib/buckets'
import type { HeatmapPoint } from '../types/analytics'

const LEVELS = ['Nothing', 'Under 30 min', '30 to 60 min', '1 to 2 hours', '2 hours or more']
const LONG_DATE = { weekday: 'long', month: 'long', day: 'numeric' } as const

/** A year at a glance, one square per day. Plain HTML: lighter than a chart library. */
export function Heatmap({ points }: { points: HeatmapPoint[] }) {
  const weeks = useMemo(() => toCalendarWeeks(points), [points])
  const byDate = useMemo(() => new Map(points.map((p) => [p.activity_date, p])), [points])
  const [selected, setSelected] = useState<HeatmapPoint | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  // On a phone the year is wider than the screen; the recent end matters most.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth
  }, [weeks])

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const date = (event.target as HTMLElement).dataset.date
    setSelected(date ? (byDate.get(date) ?? null) : null)
  }

  const activeDays = points.filter((point) => point.total_minutes > 0).length

  return (
    <div className="heatmap">
      <div className="heatmap-scroll" ref={scrollRef}>
        <div
          className="heatmap-grid"
          role="img"
          aria-label={`${pluralize(activeDays, 'active day')} in the last twelve months`}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={(event) => {
            if (event.pointerType === 'mouse') setSelected(null)
          }}
        >
          <div className="heatmap-weekdays">
            <span />
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
            <span />
          </div>
          {weeks.map((week, index) => (
            <div className="heatmap-week" key={index}>
              <span className="heatmap-month">{week.month}</span>
              {week.days.map((day, dayIndex) =>
                day ? (
                  <i
                    key={day.activity_date}
                    data-date={day.activity_date}
                    className={`level-${day.level} ${selected === day ? 'selected' : ''}`.trim()}
                  />
                ) : (
                  <i key={dayIndex} className="outside" />
                ),
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="heatmap-foot">
        <span>
          {selected
            ? `${formatDateLabel(selected.activity_date, LONG_DATE)}: ${
                selected.total_minutes ? formatDuration(selected.total_minutes) : 'nothing logged'
              }`
            : pluralize(activeDays, 'active day')}
        </span>
        <span className="heatmap-legend">
          Less
          {LEVELS.map((label, level) => (
            <i key={label} className={`level-${level}`} title={label} />
          ))}
          More
        </span>
      </div>
    </div>
  )
}
