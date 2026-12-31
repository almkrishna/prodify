import type { EChartsCoreOption } from 'echarts/core'
import { useEffect, useRef } from 'react'

import { echarts, type EChartsOption } from '../../core/lib/echarts'

export type EChartProps = {
  option: EChartsOption
  /** Fixed height in pixels; without it the chart fills its panel. */
  height?: number
  ariaLabel: string
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

/** Minimal React wrapper around the tree-shaken ECharts core. */
export default function EChartCanvas({ option, height, ariaLabel }: EChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    const chart = echarts.init(element, undefined, { renderer: 'canvas' })
    chartRef.current = chart

    const observer = new ResizeObserver(() => chart.resize())
    observer.observe(element)

    return () => {
      observer.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  useEffect(() => {
    const animated: EChartsCoreOption = { ...option, animation: !reducedMotion.matches }
    chartRef.current?.setOption(animated, { notMerge: true })
  }, [option])

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      style={{ height }}
      className="chart-surface"
    />
  )
}
