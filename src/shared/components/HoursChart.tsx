import { useMemo } from 'react'

import { chartColors, stackedBarOptions, tooltipRow } from '../../core/lib/echartsTheme'
import { formatDuration } from '../lib/format'
import { ChartLegend } from './ChartLegend'
import { EChart } from './EChart'

export type HoursPoint = {
  label: string
  /** Longer form of the label for the tooltip. */
  title: string
  studyMinutes: number
  codingMinutes: number
}

const LEGEND = [
  { label: 'Study', color: chartColors.study },
  { label: 'Coding', color: chartColors.coding },
]

/** Study and coding time stacked per day, week or month. */
export function HoursChart({
  points,
  ariaLabel,
  height,
}: {
  points: HoursPoint[]
  ariaLabel: string
  height?: number
}) {
  const option = useMemo(
    () =>
      stackedBarOptions({
        labels: points.map((point) => point.label),
        series: [
          {
            name: 'Study',
            color: chartColors.study,
            values: points.map((point) => point.studyMinutes / 60),
          },
          {
            name: 'Coding',
            color: chartColors.coding,
            values: points.map((point) => point.codingMinutes / 60),
          },
        ],
        formatAxis: (hours) => (hours % 1 === 0 ? `${hours}h` : formatDuration(hours * 60)),
        formatTooltip: (index) => {
          const point = points[index]
          if (!point) return ''
          return [
            `<strong>${point.title}</strong>`,
            tooltipRow(chartColors.study, 'Study', formatDuration(point.studyMinutes)),
            tooltipRow(chartColors.coding, 'Coding', formatDuration(point.codingMinutes)),
          ].join('')
        },
      }),
    [points],
  )

  return (
    <>
      <ChartLegend items={LEGEND} />
      <EChart option={option} height={height} ariaLabel={ariaLabel} />
    </>
  )
}
