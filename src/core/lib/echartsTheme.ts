/** Semantic chart palette shared with the CSS tokens in index.css. */
export const chartColors = {
  study: '#22d3ee',
  coding: '#fb923c',
  accent: '#06b6d4',
  success: '#34d399',
  warning: '#fbbf24',
  danger: '#f87171',
  muted: '#a1a1aa',
  grid: 'rgba(255,255,255,0.08)',
  surface: '#111113',
  text: '#fafafa',
  series: ['#22d3ee', '#fb923c', '#a78bfa', '#34d399', '#fbbf24', '#f472b6'],
}

export const defaultDarkTheme = {
  tooltip: {
    trigger: 'axis',
    backgroundColor: chartColors.surface,
    borderColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderRadius: 10,
    textStyle: { color: chartColors.text },
  },
  legend: {
    textStyle: { color: chartColors.muted },
    itemWidth: 10,
    itemHeight: 10,
    icon: 'circle',
  },
  xAxis: {
    axisLabel: { color: chartColors.muted },
    axisTick: { show: false },
    axisLine: { lineStyle: { color: chartColors.grid } },
  },
  yAxis: {
    axisLabel: { color: chartColors.muted },
    axisTick: { show: false },
    axisLine: { show: false },
    splitLine: { lineStyle: { color: chartColors.grid } },
  },
  grid: {
    left: 0,
    right: 0,
    top: 40,
    bottom: 20,
    containLabel: true,
  },
  color: chartColors.series,
}

export function applyBarSeries(name: string, data: number[], color: string = chartColors.study) {
  return {
    name,
    type: 'bar' as const,
    data,
    itemStyle: { color, borderRadius: [6, 6, 0, 0] },
    barMaxWidth: 28,
  }
}

export function applyLineSeries(
  name: string,
  data: (number | null)[],
  color: string = chartColors.study,
  smooth: boolean = true,
) {
  return {
    name,
    type: 'line' as const,
    data,
    smooth,
    lineStyle: { color, width: 2 },
    itemStyle: { color },
    symbol: 'circle',
    symbolSize: 6,
    areaStyle: { color, opacity: 0.08 },
  }
}

export function applyPieSeries(data: { name: string; value: number }[]) {
  return {
    type: 'pie' as const,
    data,
    radius: ['45%', '72%'],
    center: ['50%', '46%'],
    itemStyle: { borderWidth: 2, borderColor: chartColors.surface, borderRadius: 6 },
    label: { show: false },
    labelLine: { show: false },
  }
}
