import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  CalendarCheck,
  CalendarDays,
  Clock,
  Code2,
  GraduationCap,
  Layers,
  ListChecks,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { queryKeys } from '../../../core/constants/queryKeys'
import { chartColors } from '../../../core/lib/echartsTheme'
import { ChipGroup } from '../../../shared/components/ChipGroup'
import { EmptyState } from '../../../shared/components/EmptyState'
import { HoursChart } from '../../../shared/components/HoursChart'
import { MetricCard } from '../../../shared/components/MetricCard'
import { PageHeader } from '../../../shared/components/PageHeader'
import { QueryError } from '../../../shared/components/QueryError'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import { formatDuration, formatHoursAsDuration, pluralize } from '../../../shared/lib/format'
import { Heatmap } from '../components/Heatmap'
import { ProblemsChart } from '../components/ProblemsChart'
import { RankedBars } from '../components/RankedBars'
import { bucketLabels } from '../lib/buckets'
import { analyticsService } from '../services/analyticsService'
import type { AnalyticsRange, AnalyticsSummary } from '../types/analytics'

const RANGES: { value: AnalyticsRange; label: string; before: string }[] = [
  { value: '7d', label: '7 days', before: 'the 7 days before' },
  { value: '30d', label: '30 days', before: 'the 30 days before' },
  { value: '90d', label: '13 weeks', before: 'the 13 weeks before' },
  { value: '12m', label: '12 months', before: 'a year earlier' },
  { value: 'all', label: 'All time', before: '' },
]
const DEFAULT_RANGE: AnalyticsRange = '30d'

function changeHint(change: number | null, before: string): string | undefined {
  if (change === null) return undefined
  const rounded = Math.round(change)
  if (rounded === 0) return `Same as ${before}`
  return `${Math.abs(rounded)}% ${rounded > 0 ? 'more' : 'less'} than ${before}`
}

function SummaryCards({ summary, before }: { summary: AnalyticsSummary; before: string }) {
  return (
    <section className="metric-grid" aria-label="Summary">
      <MetricCard
        icon={Clock}
        label="Total time"
        value={formatDuration(summary.total_minutes)}
        hint={changeHint(summary.change_percentage, before)}
        tone="success"
      />
      <MetricCard icon={CalendarCheck} label="Active days" value={summary.days_active} />
      <MetricCard icon={Layers} label="Sessions" value={summary.sessions} />
      <MetricCard
        icon={GraduationCap}
        label="Average study"
        value={formatHoursAsDuration(summary.average_study_session_hours)}
        hint="per session"
      />
      <MetricCard
        icon={Code2}
        label="Average coding"
        value={formatHoursAsDuration(summary.average_coding_session_hours)}
        hint="per session"
        tone="coding"
      />
      <MetricCard
        icon={CalendarDays}
        label="Best weekday"
        value={summary.most_productive_day ?? '–'}
        hint="by time logged"
        tone="warning"
      />
    </section>
  )
}

function Panel({
  title,
  description,
  query,
  isEmpty,
  emptyText = 'Nothing logged in this period.',
  className = '',
  children,
}: {
  title: string
  description?: string
  query: { isLoading: boolean; isError: boolean; error: unknown; refetch: () => unknown }
  isEmpty: boolean
  emptyText?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`panel ${className}`.trim()}>
      <SectionHeading title={title} description={description} />
      {query.isLoading ? (
        <div className="skeleton" style={{ height: 220 }} />
      ) : query.isError ? (
        <QueryError title="Unable to load this chart" error={query.error} onRetry={query.refetch} />
      ) : isEmpty ? (
        <EmptyState description={emptyText} />
      ) : (
        children
      )}
    </section>
  )
}

export function AnalyticsPage() {
  const [params, setParams] = useSearchParams()
  const selected = RANGES.find((option) => option.value === params.get('range'))
  const { value: range, before } = selected ?? RANGES.find((r) => r.value === DEFAULT_RANGE)!

  const trendQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'trend', range],
    queryFn: () => analyticsService.getTrend(range),
    placeholderData: keepPreviousData,
  })
  const subjectsQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'subjects', range],
    queryFn: () => analyticsService.getSubjects(range),
    placeholderData: keepPreviousData,
  })
  const languagesQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'languages', range],
    queryFn: () => analyticsService.getLanguages(range),
    placeholderData: keepPreviousData,
  })
  const insightsQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'insights', range],
    queryFn: () => analyticsService.getInsights(range),
    placeholderData: keepPreviousData,
  })
  const heatmapQuery = useQuery({
    queryKey: [...queryKeys.analytics, 'heatmap'],
    queryFn: analyticsService.getHeatmap,
  })

  const trend = trendQuery.data
  const points = useMemo(
    () =>
      (trend?.items ?? []).map((item) => ({
        ...bucketLabels(item.activity_date, trend?.granularity ?? 'day'),
        studyMinutes: item.study_minutes,
        codingMinutes: item.coding_minutes,
        problems: item.problems_solved,
      })),
    [trend],
  )
  const summary = insightsQuery.data?.summary
  const hasProblems = points.some((point) => point.problems > 0)

  return (
    <>
      <PageHeader
        documentTitle="Analytics"
        eyebrow="Analyze"
        title="Where your time goes"
        subtitle="Worked out from your sessions each time you open this page."
        actions={
          <ChipGroup
            label="Date range"
            options={RANGES}
            value={range}
            onChange={(next) =>
              setParams(next === DEFAULT_RANGE ? {} : { range: next }, {
                replace: true,
                preventScrollReset: true,
              })
            }
          />
        }
      />

      {summary ? <SummaryCards summary={summary} before={before} /> : null}

      <Panel
        title="Time logged"
        description={trend ? `Per ${trend.granularity}` : undefined}
        query={trendQuery}
        isEmpty={points.length === 0}
      >
        <HoursChart
          points={points}
          height={280}
          ariaLabel={`Study ${formatDuration(summary?.study_minutes ?? 0)} and coding ${formatDuration(summary?.coding_minutes ?? 0)} over the selected period. The table below has every value.`}
        />
        <details className="chart-table">
          <summary>
            <ListChecks size={14} aria-hidden="true" />
            Show as table
          </summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Period</th>
                  <th scope="col">Study</th>
                  <th scope="col">Coding</th>
                  <th scope="col">Problems</th>
                </tr>
              </thead>
              <tbody>
                {points.map((point) => (
                  <tr key={point.title}>
                    <th scope="row">{point.title}</th>
                    <td>{formatDuration(point.studyMinutes)}</td>
                    <td>{formatDuration(point.codingMinutes)}</td>
                    <td>{point.problems}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Panel>

      <div className="two-columns">
        <Panel
          title="Subjects"
          description="Study time. Pick one to see its sessions."
          query={subjectsQuery}
          isEmpty={!subjectsQuery.data?.length}
          emptyText="Add a subject to your study sessions to see how they compare."
        >
          <RankedBars
            color={chartColors.study}
            items={(subjectsQuery.data ?? []).map((item) => ({
              name: item.subject,
              minutes: item.total_minutes,
              percentage: item.percentage,
              to: `/activities?subject=${encodeURIComponent(item.subject)}`,
            }))}
          />
        </Panel>

        <Panel
          title="Languages"
          description="Coding time."
          query={languagesQuery}
          isEmpty={!languagesQuery.data?.length}
          emptyText="Add a language to your coding sessions to see how they compare."
        >
          <RankedBars
            color={chartColors.coding}
            items={(languagesQuery.data ?? []).map((item) => ({
              name: item.language,
              minutes: item.total_minutes,
              percentage: item.percentage,
              detail: item.problems_solved
                ? `${pluralize(item.problems_solved, 'problem')} solved`
                : undefined,
            }))}
          />
        </Panel>
      </div>

      {hasProblems ? (
        <Panel
          title="Problems solved"
          description={trend ? `Per ${trend.granularity}` : undefined}
          query={trendQuery}
          isEmpty={false}
        >
          <ProblemsChart points={points} />
        </Panel>
      ) : null}

      <Panel
        title="Twelve months"
        description="One square per day. Brighter means more time."
        query={heatmapQuery}
        isEmpty={!heatmapQuery.data?.some((day) => day.total_minutes > 0)}
        emptyText="Your active days appear here."
      >
        <Heatmap points={heatmapQuery.data ?? []} />
      </Panel>

      <Panel
        title="What stands out"
        query={insightsQuery}
        isEmpty={!insightsQuery.data?.items.length}
        emptyText="Log a few sessions in this period to see patterns."
      >
        <div className="insight-grid">
          {insightsQuery.data?.items.map((insight) => (
            <article className="item insight" key={`${insight.type}-${insight.title}`}>
              <h3>{insight.title}</h3>
              {insight.value ? <strong>{insight.value}</strong> : null}
              <p>{insight.description}</p>
            </article>
          ))}
        </div>
      </Panel>
    </>
  )
}
