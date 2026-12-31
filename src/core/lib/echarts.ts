// Tree-shaken ECharts build: only what the app draws. Rankings and the heatmap are plain HTML.
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import * as echarts from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

export { echarts }
/** Loose option type: ECharts' own option types are not spreadable in TS. */
export type EChartsOption = Record<string, unknown>
