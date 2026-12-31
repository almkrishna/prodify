import { lazy, Suspense } from 'react'

import type { EChartProps } from './EChartCanvas'

// The chart library is by far the largest download, so the rest of the page goes first.
const EChartCanvas = lazy(() => import('./EChartCanvas'))

export function EChart(props: EChartProps) {
  return (
    <Suspense
      fallback={<div className="chart-surface skeleton" style={{ height: props.height }} />}
    >
      <EChartCanvas {...props} />
    </Suspense>
  )
}
