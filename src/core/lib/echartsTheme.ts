import type { EChartsOption } from './echarts'

/**
 * Chart fills. Darker than the --study/--coding text colours on purpose: this pair passes
 * the lightness, contrast and colour-blindness checks as large areas on --surface.
 */
export const chartColors = {
  study: '#06a3c4',
  coding: '#ea6a1a',
  surface: '#101115',
  text: '#f4f4f5',
  muted: '#a1a1aa',
  grid: 'rgba(255,255,255,0.07)',
  hover: 'rgba(255,255,255,0.05)',
}

export type BarSeries = { name: string; color: string; values: number[] }

type StackedBarsInput = {
  labels: string[]
  series: BarSeries[]
  formatAxis: (value: number) => string
  /** Tooltip HTML for one bar. Only pass text the app wrote, never user input. */
  formatTooltip: (index: number) => string
  /** Whole steps only, for things that are counted. */
  integerAxis?: boolean
}

const ROUNDED_TOP = [4, 4, 0, 0]

/** Thin bars on one axis; the end of each stack is rounded, segments sit 2px apart. */
export function stackedBarOptions({
  labels,
  series,
  formatAxis,
  formatTooltip,
  integerAxis = false,
}: StackedBarsInput): EChartsOption {
  const isTopSegment = (seriesIndex: number, index: number) =>
    series.slice(seriesIndex + 1).every((later) => !later.values[index])

  return {
    animationDuration: 300,
    grid: { left: 4, right: 4, top: 12, bottom: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: chartColors.hover } },
      backgroundColor: '#1d1e24',
      borderColor: 'rgba(255,255,255,0.14)',
      borderWidth: 1,
      padding: [10, 12],
      textStyle: { color: chartColors.text, fontSize: 13 },
      confine: true,
      formatter: (points: { dataIndex: number }[]) => formatTooltip(points[0]?.dataIndex ?? 0),
    },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: { color: chartColors.muted, hideOverlap: true },
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,0.14)' } },
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      ...(integerAxis ? { minInterval: 1 } : {}),
      axisLabel: { color: chartColors.muted, formatter: formatAxis },
      splitLine: { lineStyle: { color: chartColors.grid } },
    },
    series: series.map(({ name, color, values }, seriesIndex) => ({
      name,
      type: 'bar',
      stack: 'total',
      barMaxWidth: 24,
      emphasis: { disabled: true },
      data: values.map((value, index) => ({
        value,
        itemStyle: {
          color,
          borderColor: chartColors.surface,
          borderWidth: series.length > 1 ? 1 : 0,
          borderRadius: isTopSegment(seriesIndex, index) ? ROUNDED_TOP : 0,
        },
      })),
    })),
  }
}

export function tooltipRow(color: string, label: string, value: string): string {
  return `<div style="display:flex;gap:8px;align-items:center;margin-top:4px">
    <span style="width:10px;height:10px;border-radius:3px;background:${color}"></span>
    <span style="color:${chartColors.muted}">${label}</span>
    <strong style="margin-left:auto;padding-left:16px">${value}</strong>
  </div>`
}
