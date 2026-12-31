import { useMemo } from 'react'

import { chartColors, stackedBarOptions, tooltipRow } from '../../../core/lib/echartsTheme'
import { EChart } from '../../../shared/components/EChart'

type ProblemsPoint = { label: string; title: string; problems: number }

export function ProblemsChart({ points }: { points: ProblemsPoint[] }) {
  const option = useMemo(
    () =>
      stackedBarOptions({
        labels: points.map((point) => point.label),
        series: [
          {
            name: 'Problems solved',
            color: chartColors.coding,
            values: points.map((point) => point.problems),
          },
        ],
        integerAxis: true,
        formatAxis: String,
        formatTooltip: (index) => {
          const point = points[index]
          return point
            ? `<strong>${point.title}</strong>${tooltipRow(chartColors.coding, 'Solved', String(point.problems))}`
            : ''
        },
      }),
    [points],
  )
  const total = points.reduce((sum, point) => sum + point.problems, 0)

  return <EChart option={option} height={220} ariaLabel={`${total} problems solved in total`} />
}
