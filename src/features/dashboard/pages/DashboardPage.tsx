import { useQuery } from '@tanstack/react-query'
import { Clock, Code2, Flame, Layers, Sparkles, Target, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import { applyBarSeries, chartColors, defaultDarkTheme } from '../../../core/lib/echartsTheme'
import { Banner } from '../../../shared/components/Banner'
import { EChart } from '../../../shared/components/EChart'
import { EmptyState } from '../../../shared/components/EmptyState'
import { MetricCard } from '../../../shared/components/MetricCard'
import { PageHeader } from '../../../shared/components/PageHeader'
import {
  formatDateLabel,
  formatDuration,
  formatHours,
  formatTime,
  relativeDay,
} from '../../../shared/lib/format'
import { useAuth } from '../../auth/context/useAuth'
import { ReviewPrompts } from '../../review/components/ReviewPrompts'
import { ConsistencyCard } from '../components/ConsistencyCard'
import { dashboardService } from '../services/dashboardService'
import type { DashboardData } from '../types/dashboard'

function buildChartOption(data: DashboardData['mini_chart']) {
  return {
    ...defaultDarkTheme,
    legend: { ...defaultDarkTheme.legend, data: ['Study', 'Coding'], top: 0 },
    xAxis: {
      ...defaultDarkTheme.xAxis,
      type: 'category',
      data: data.map((item) => formatDateLabel(item.activity_date, { weekday: 'short' })),
    },
    yAxis: {
      ...defaultDarkTheme.yAxis,
      type: 'value',
      name: 'hours',
      nameTextStyle: { color: chartColors.muted },
    },
    series: [
      {
        ...applyBarSeries(
          'Study',
          data.map((item) => item.study_hours),
          chartColors.study,
        ),
        stack: 'hours',
      },
      {
        ...applyBarSeries(
          'Coding',
          data.map((item) => item.coding_hours),
          chartColors.coding,
        ),
        stack: 'hours',
      },
    ],
  }
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 5) return 'Late night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function DashboardContent({ data }: { data: DashboardData }) {
  const chartOption = useMemo(() => buildChartOption(data.mini_chart), [data.mini_chart])
  const hasChartData = data.mini_chart.some((item) => item.study_hours + item.coding_hours > 0)

  return (
    <>
      {data.due_reviews > 0 ? (
        <Banner
          tone="info"
          title={`${data.due_reviews} recall ${data.due_reviews === 1 ? 'check' : 'checks'} due`}
          description="Thirty seconds each. Checking what you still remember is how learning sticks."
          action={
            <Link className="btn-secondary btn-sm" to="/review#recall">
              Review now
            </Link>
          }
        />
      ) : null}

      <ConsistencyCard consistency={data.consistency} />

      <section className="grid grid-metrics">
        <MetricCard
          icon={<Clock size={18} />}
          label="Study today"
          value={formatHours(data.today.study_hours)}
        />
        <MetricCard
          icon={<Code2 size={18} />}
          label="Coding today"
          value={formatHours(data.today.coding_hours)}
          tone="coding"
        />
        <MetricCard
          icon={<Layers size={18} />}
          label="Sessions today"
          value={String(data.today.sessions)}
          hint={
            data.today.problems_solved ? `${data.today.problems_solved} problems solved` : undefined
          }
        />
        <MetricCard
          icon={<Flame size={18} />}
          label="Day streak"
          value={`${data.streak.current}`}
          hint={`Longest ${data.streak.longest}`}
          tone="warning"
        />
        <MetricCard
          icon={<Trophy size={18} />}
          label="Weeks on target"
          value={String(data.consistency.weeks_streak)}
          tone="success"
        />
        <MetricCard
          icon={<Target size={18} />}
          label="Goal progress"
          value={data.goal_progress ? `${Math.round(data.goal_progress.completed)}%` : 'None'}
          hint={
            data.goal_progress
              ? `${data.goal_progress.active_goals} active ${data.goal_progress.active_goals === 1 ? 'goal' : 'goals'}`
              : 'Create one in Goals'
          }
        />
      </section>

      {!data.has_activity_data ? (
        <section className="dashboard-empty">
          <h2>Nothing logged yet.</h2>
          <p>
            Start a timer or quick-log a session. The dashboard, analytics and weekly review all
            build from it.
          </p>
          <Link className="btn-primary" to="/activities">
            Log your first session
          </Link>
        </section>
      ) : null}

      <section className="dashboard-layout">
        <article className="dashboard-panel">
          <div className="section-heading">
            <div>
              <h2>Last 7 days</h2>
              <p>Hours per day, study in cyan and coding in orange.</p>
            </div>
            <Link to="/analytics">Full analytics</Link>
          </div>
          {hasChartData ? (
            <EChart
              option={chartOption}
              height={260}
              ariaLabel="Hours logged in the last seven days"
            />
          ) : (
            <EmptyState description="No hours in the last seven days yet." />
          )}
        </article>

        <article className="dashboard-panel">
          <div className="section-heading">
            <div>
              <h2>Recent sessions</h2>
            </div>
            <Link to="/activities">View all</Link>
          </div>
          {data.recent_activities.length === 0 ? (
            <EmptyState description="No sessions yet." />
          ) : (
            <div className="dashboard-recent-list">
              {data.recent_activities.map((activity) => (
                <article className="dashboard-recent-item" key={activity.id}>
                  <div>
                    <span className={`activity-pill ${activity.activity_type.toLowerCase()}`}>
                      {activity.activity_type}
                    </span>
                    <h3>{activity.activity_name}</h3>
                    <p>
                      {relativeDay(activity.activity_date)} at {formatTime(activity.start_time)}
                    </p>
                  </div>
                  <strong>{formatDuration(activity.duration_minutes)}</strong>
                </article>
              ))}
            </div>
          )}
        </article>
      </section>

      <ReviewPrompts limit={3} compact />
    </>
  )
}

export function DashboardPage() {
  const { user } = useAuth()
  const dashboardQuery = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: dashboardService.getDashboard,
  })

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title={`${greeting()}${user?.name ? `, ${user.name.split(' ')[0]}` : ''}.`}
        subtitle="Everything here is calculated live from your logged sessions. No stored totals, no fake numbers."
        actions={
          <Link className="btn-primary" to="/activities">
            <Sparkles size={16} />
            Log a session
          </Link>
        }
      />

      {dashboardQuery.isLoading ? (
        <>
          <div className="skeleton" style={{ height: 200, marginBottom: 18 }} />
          <div className="skeleton" style={{ height: 120 }} />
        </>
      ) : null}

      {dashboardQuery.isError ? (
        <EmptyState
          title="Unable to load the dashboard"
          description={getErrorMessage(dashboardQuery.error)}
          action={
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void dashboardQuery.refetch()}
            >
              Try again
            </button>
          }
        />
      ) : null}

      {dashboardQuery.data ? <DashboardContent data={dashboardQuery.data} /> : null}
    </>
  )
}
