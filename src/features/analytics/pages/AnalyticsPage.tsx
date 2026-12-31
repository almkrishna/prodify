import { useQuery } from '@tanstack/react-query'
import { BarChart3, CalendarDays, Clock, Code2, Flame, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import {
  applyBarSeries,
  applyLineSeries,
  applyPieSeries,
  chartColors,
  defaultDarkTheme,
} from '../../../core/lib/echartsTheme'
import { EChart } from '../../../shared/components/EChart'
import { EmptyState } from '../../../shared/components/EmptyState'
import { MetricCard } from '../../../shared/components/MetricCard'
import { PageHeader } from '../../../shared/components/PageHeader'
import { formatDateLabel, formatDuration, formatHours } from '../../../shared/lib/format'
import { analyticsService } from '../services/analyticsService'
import type {
  AnalyticsRange,
  CodingAnalyticsPoint,
  ComparisonAnalyticsPoint,
  HeatmapPoint,
  LanguageDistributionItem,
  StudyAnalyticsPoint,
  SubjectDistributionItem,
} from '../types/analytics'

const RANGE_OPTIONS: { value: AnalyticsRange; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'year', label: 'This year' },
  { value: 'all', label: 'All time' },
]

function axisOptions(labels: string[], legend: string[], series: unknown[]) {
  return {
    ...defaultDarkTheme,
    legend: { ...defaultDarkTheme.legend, data: legend, top: 0 },
    xAxis: { ...defaultDarkTheme.xAxis, type: 'category', data: labels },
    yAxis: { ...defaultDarkTheme.yAxis, type: 'value' },
    series,
  }
}

const dateLabel = (value: string) => formatDateLabel(value)

function studyOptions(data: StudyAnalyticsPoint[]) {
  return axisOptions(
    data.map((item) => dateLabel(item.activity_date)),
    ['Study hours'],
    [
      applyLineSeries(
        'Study hours',
        data.map((item) => item.study_hours),
        chartColors.study,
      ),
    ],
  )
}

function codingOptions(data: CodingAnalyticsPoint[]) {
  return axisOptions(
    data.map((item) => dateLabel(item.activity_date)),
    ['Coding hours', 'Problems solved'],
    [
      applyLineSeries(
        'Coding hours',
        data.map((item) => item.coding_hours),
        chartColors.coding,
      ),
      applyBarSeries(
        'Problems solved',
        data.map((item) => item.problems_solved),
        chartColors.warning,
      ),
    ],
  )
}

function comparisonOptions(data: ComparisonAnalyticsPoint[]) {
  return axisOptions(
    data.map((item) => dateLabel(item.activity_date)),
    ['Study', 'Coding'],
    [
      applyLineSeries(
        'Study',
        data.map((item) => item.study_hours),
        chartColors.study,
      ),
      applyLineSeries(
        'Coding',
        data.map((item) => item.coding_hours),
        chartColors.coding,
      ),
    ],
  )
}

function pieOptions(items: { name: string; value: number }[]) {
  return {
    ...defaultDarkTheme,
    tooltip: {
      ...defaultDarkTheme.tooltip,
      trigger: 'item',
      formatter: (params: { name: string; value: number; percent: number }) =>
        `${params.name}: ${formatDuration(params.value)} (${params.percent}%)`,
    },
    legend: { ...defaultDarkTheme.legend, bottom: 0, type: 'scroll' },
    series: [applyPieSeries(items)],
  }
}

function heatmapOptions(data: HeatmapPoint[]) {
  const startDate = data[0]?.activity_date ?? new Date().toISOString().slice(0, 10)
  const endDate = data.at(-1)?.activity_date ?? startDate

  return {
    ...defaultDarkTheme,
    tooltip: {
      ...defaultDarkTheme.tooltip,
      trigger: 'item',
      formatter: (params: { value: [string, number, number] }) => {
        const [activityDate, minutes] = params.value
        return `${formatDateLabel(activityDate, { weekday: 'short', month: 'short', day: 'numeric' })}<br />${formatDuration(minutes)} logged`
      },
    },
    visualMap: {
      min: 0,
      max: 4,
      type: 'piecewise',
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      textStyle: { color: chartColors.muted },
      inRange: { color: ['#15161b', '#164e63', '#0e7490', '#06b6d4', '#67e8f9'] },
    },
    calendar: {
      top: 24,
      left: 28,
      right: 12,
      bottom: 58,
      range: [startDate, endDate],
      cellSize: ['auto', 14],
      splitLine: { lineStyle: { color: chartColors.grid } },
      itemStyle: { color: '#15161b', borderColor: '#0b0c10', borderWidth: 3 },
      dayLabel: { color: chartColors.muted, firstDay: 1 },
      monthLabel: { color: chartColors.muted },
      yearLabel: { show: false },
    },
    series: [
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        data: data.map((item) => [item.activity_date, item.total_minutes, item.level]),
      },
    ],
  }
}

function ChartPanel({
  title,
  description,
  isEmpty,
  isLoading,
  children,
}: {
  title: string
  description?: string
  isEmpty: boolean
  isLoading: boolean
  children: React.ReactNode
}) {
  return (
    <article className="dashboard-panel">
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
      </div>
      {isLoading ? (
        <div className="skeleton" style={{ height: 280 }} />
      ) : isEmpty ? (
        <EmptyState description="No data for this period." />
      ) : (
        children
      )}
    </article>
  )
}

export function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>('30d')

  const studyQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'study', range],
    queryFn: () => analyticsService.getStudy(range),
  })
  const codingQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'coding', range],
    queryFn: () => analyticsService.getCoding(range),
  })
  const comparisonQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'comparison', range],
    queryFn: () => analyticsService.getComparison(range),
  })
  const subjectsQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'subjects', range],
    queryFn: () => analyticsService.getSubjects(range),
  })
  const languagesQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'languages', range],
    queryFn: () => analyticsService.getLanguages(range),
  })
  const heatmapQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'heatmap'],
    queryFn: () => analyticsService.getHeatmap('year'),
  })
  const insightsQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'insights', range],
    queryFn: () => analyticsService.getInsights(range),
  })

  const study = useMemo(() => studyOptions(studyQuery.data ?? []), [studyQuery.data])
  const coding = useMemo(() => codingOptions(codingQuery.data ?? []), [codingQuery.data])
  const comparison = useMemo(
    () => comparisonOptions(comparisonQuery.data ?? []),
    [comparisonQuery.data],
  )
  const subjects = useMemo(
    () =>
      pieOptions(
        (subjectsQuery.data ?? []).map((item: SubjectDistributionItem) => ({
          name: item.subject,
          value: item.total_minutes,
        })),
      ),
    [subjectsQuery.data],
  )
  const languages = useMemo(
    () =>
      pieOptions(
        (languagesQuery.data ?? []).map((item: LanguageDistributionItem) => ({
          name: item.language,
          value: item.total_minutes,
        })),
      ),
    [languagesQuery.data],
  )
  const heatmap = useMemo(() => heatmapOptions(heatmapQuery.data ?? []), [heatmapQuery.data])

  const summary = insightsQuery.data?.summary
  const anyError = [
    studyQuery,
    codingQuery,
    comparisonQuery,
    subjectsQuery,
    languagesQuery,
    heatmapQuery,
    insightsQuery,
  ].find((query) => query.isError)

  return (
    <>
      <PageHeader
        eyebrow="Analyze"
        title="Your learning, charted"
        subtitle="Every chart is computed from your sessions when you open this page. Study is cyan, coding is orange."
        actions={
          <div className="chip-row" role="radiogroup" aria-label="Date range">
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={range === option.value}
                className={`chip ${range === option.value ? 'active' : ''}`.trim()}
                onClick={() => setRange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        }
      />

      {anyError ? (
        <EmptyState
          title="Some analytics failed to load"
          description={getErrorMessage(anyError.error)}
        />
      ) : null}

      {summary ? (
        <section className="grid grid-metrics">
          <MetricCard
            icon={<Flame size={18} />}
            label="Current streak"
            value={`${summary.current_streak}d`}
            tone="warning"
          />
          <MetricCard
            icon={<Trophy size={18} />}
            label="Longest streak"
            value={`${summary.longest_streak}d`}
            tone="success"
          />
          <MetricCard
            icon={<Clock size={18} />}
            label="Avg study session"
            value={formatHours(summary.average_study_session_hours)}
          />
          <MetricCard
            icon={<Code2 size={18} />}
            label="Avg coding session"
            value={formatHours(summary.average_coding_session_hours)}
            tone="coding"
          />
          <MetricCard
            icon={<CalendarDays size={18} />}
            label="Best weekday"
            value={summary.most_productive_day ?? 'No data'}
          />
          <MetricCard
            icon={<BarChart3 size={18} />}
            label="Top subject"
            value={summary.most_studied_subject ?? 'No data'}
          />
        </section>
      ) : null}

      <section className="analytics-layout">
        <ChartPanel
          title="Study hours"
          isEmpty={!studyQuery.data?.length}
          isLoading={studyQuery.isLoading}
        >
          <EChart option={study} height={280} ariaLabel="Study hours over time" />
        </ChartPanel>

        <ChartPanel
          title="Coding hours and problems"
          isEmpty={!codingQuery.data?.length}
          isLoading={codingQuery.isLoading}
        >
          <EChart
            option={coding}
            height={280}
            ariaLabel="Coding hours and problems solved over time"
          />
        </ChartPanel>

        <ChartPanel
          title="Study vs coding"
          description="Balance between learning and applying."
          isEmpty={!comparisonQuery.data?.length}
          isLoading={comparisonQuery.isLoading}
        >
          <EChart option={comparison} height={280} ariaLabel="Study versus coding hours" />
        </ChartPanel>

        <ChartPanel
          title="Subjects"
          isEmpty={!subjectsQuery.data?.length}
          isLoading={subjectsQuery.isLoading}
        >
          <EChart option={subjects} height={280} ariaLabel="Study time by subject" />
        </ChartPanel>

        <ChartPanel
          title="Languages"
          isEmpty={!languagesQuery.data?.length}
          isLoading={languagesQuery.isLoading}
        >
          <EChart option={languages} height={280} ariaLabel="Coding time by language" />
        </ChartPanel>

        <ChartPanel
          title="Activity heatmap"
          description="This year, one cell per day."
          isEmpty={!heatmapQuery.data?.length}
          isLoading={heatmapQuery.isLoading}
        >
          <EChart option={heatmap} height={280} ariaLabel="Daily activity heatmap for the year" />
        </ChartPanel>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>Insights for this range</h2>
            <p>Rule-based observations. For what to do about them, open Improve.</p>
          </div>
        </div>
        {insightsQuery.isLoading ? <div className="skeleton" style={{ height: 90 }} /> : null}
        {insightsQuery.data?.items.length ? (
          <div className="analytics-insight-list">
            {insightsQuery.data.items.map((insight, index) => (
              <article key={`${insight.type}-${index}`} className="analytics-insight">
                <strong>{insight.title}</strong>
                <p>{insight.description}</p>
                {insight.value ? <span>{insight.value}</span> : null}
              </article>
            ))}
          </div>
        ) : !insightsQuery.isLoading ? (
          <EmptyState description="No insights for this period yet." />
        ) : null}
      </section>
    </>
  )
}
