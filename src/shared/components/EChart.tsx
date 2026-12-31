import { useEffect, useRef } from 'react'

import type { EChartsCoreOption } from 'echarts/core'

import { echarts, type EChartsOption } from '../../core/lib/echarts'

type EChartProps = {
  option: EChartsOption
  height?: number
  ariaLabel?: string
}

/** Minimal React wrapper around the tree-shaken ECharts core (replaces echarts-for-react). */
export function EChart({ option, height = 280, ariaLabel }: EChartProps) {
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
    chartRef.current?.setOption(option as EChartsCoreOption, { notMerge: true })
  }, [option])

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      style={{ width: '100%', height }}
      className="chart-surface"
    />
  )
}
