import { useQuery } from '@tanstack/react-query'
import { Clock, Code2, Flame, Layers, Plus, Target, TrendingUp } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import { queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { HoursChart } from '../../../shared/components/HoursChart'
import { MetricCard } from '../../../shared/components/MetricCard'
import { PageHeader } from '../../../shared/components/PageHeader'
import { PageSkeleton } from '../../../shared/components/PageSkeleton'
import { QueryError } from '../../../shared/components/QueryError'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import {
  formatDateLabel,
  formatDuration,
  formatHoursAsDuration,
  formatTime,
  pluralize,
  relativeDay,
} from '../../../shared/lib/format'
import { useAuth } from '../../auth/context/useAuth'
import { ReviewPrompts } from '../../review/components/ReviewPrompts'
import { ConsistencyCard } from '../components/ConsistencyCard'
import { dashboardService } from '../services/dashboardService'
import type { DashboardData } from '../types/dashboard'

function greeting() {
  const hour = new Date().getHours()
  if (hour < 5) return 'Up late'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function FirstSteps() {
  return (
    <section className="panel first-steps">
      <h2>Your dashboard fills itself</h2>
      <p>
        Log one session and the charts, streaks and weekly review start working. It takes about ten
        seconds.
      </p>
      <Link className="btn-primary" to="/activities">
        Log your first session
      </Link>
    </section>
  )
}

function DashboardContent({ data }: { data: DashboardData }) {
  const chartPoints = useMemo(
    () =>
      data.mini_chart.map((day) => ({
        label: formatDateLabel(day.activity_date, { weekday: 'short' }),
        title: formatDateLabel(day.activity_date, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        }),
        studyMinutes: Math.round(day.study_hours * 60),
        codingMinutes: Math.round(day.coding_hours * 60),
      })),
    [data.mini_chart],
  )
  const weekMinutes = chartPoints.reduce(
    (total, point) => total + point.studyMinutes + point.codingMinutes,
    0,
  )
  const isRecord = data.streak.current > 0 && data.streak.current === data.streak.longest

  return (
    <>
      {data.has_activity_data ? null : <FirstSteps />}

      <ConsistencyCard consistency={data.consistency} today={data.local_date} />

      <section className="metric-grid" aria-label="Today and recent totals">
        <MetricCard
          icon={Clock}
          label="Study today"
          value={formatHoursAsDuration(data.today.study_hours)}
        />
        <MetricCard
          icon={Code2}
          label="Coding today"
          value={formatHoursAsDuration(data.today.coding_hours)}
          tone="coding"
        />
        <MetricCard
          icon={Layers}
          label="Sessions today"
          value={data.today.sessions}
          hint={
            data.today.problems_solved
              ? `${pluralize(data.today.problems_solved, 'problem')} solved`
              : undefined
          }
        />
        <MetricCard
          icon={TrendingUp}
          label="Last 7 days"
          value={formatDuration(weekMinutes)}
          tone="success"
        />
        <MetricCard
          icon={Flame}
          label="Day streak"
          value={data.streak.current}
          hint={isRecord ? 'Your best yet' : `Best: ${pluralize(data.streak.longest, 'day')}`}
          tone="warning"
        />
        <MetricCard
          icon={Target}
          label="Goal progress"
          value={data.goal_progress ? `${Math.round(data.goal_progress.completed)}%` : '–'}
          hint={
            data.goal_progress ? (
              pluralize(data.goal_progress.active_goals, 'active goal')
            ) : (
              <Link to="/goals">Set a goal</Link>
            )
          }
        />
      </section>

      <ReviewPrompts limit={3} compact />

      <section className="dashboard-layout">
        <article className="panel chart-panel">
          <SectionHeading
            title="Last 7 days"
            action={<Link to="/analytics">Full analytics</Link>}
          />
          {weekMinutes > 0 ? (
            <HoursChart
              points={chartPoints}
              ariaLabel={`${formatDuration(weekMinutes)} logged in the last seven days`}
            />
          ) : (
            <EmptyState description="Nothing logged in the last seven days." />
          )}
        </article>

        <article className="panel">
          <SectionHeading title="Recent sessions" action={<Link to="/activities">View all</Link>} />
          {data.recent_activities.length === 0 ? (
            <EmptyState description="Your latest sessions show up here." />
          ) : (
            <ul className="recent-list">
              {data.recent_activities.map((activity) => (
                <li key={activity.id} className={activity.activity_type.toLowerCase()}>
                  <div>
                    <h3>{activity.activity_name}</h3>
                    <p>
                      {activity.activity_type} · {relativeDay(activity.activity_date)} at{' '}
                      {formatTime(activity.start_time)}
                    </p>
                  </div>
                  <strong>{formatDuration(activity.duration_minutes)}</strong>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>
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
        documentTitle="Dashboard"
        eyebrow="Dashboard"
        title={`${greeting()}${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
        subtitle="Where your week stands, worked out live from the sessions you logged."
        actions={
          <Link className="btn-primary" to="/activities">
            <Plus size={16} aria-hidden="true" />
            Log a session
          </Link>
        }
      />

      {dashboardQuery.isLoading ? <PageSkeleton /> : null}
      {dashboardQuery.isError && !dashboardQuery.data ? (
        <QueryError
          title="Unable to load the dashboard"
          error={dashboardQuery.error}
          onRetry={dashboardQuery.refetch}
        />
      ) : null}
      {dashboardQuery.data ? <DashboardContent data={dashboardQuery.data} /> : null}
    </>
  )
}
