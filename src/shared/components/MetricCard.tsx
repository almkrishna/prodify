import type { ReactNode } from 'react'

type MetricCardProps = {
  icon: ReactNode
  label: string
  value: string
  hint?: string
  tone?: 'default' | 'coding' | 'success' | 'warning'
}

export function MetricCard({ icon, label, value, hint, tone = 'default' }: MetricCardProps) {
  return (
    <article className="dashboard-metric">
      <div className={`dashboard-metric-icon ${tone === 'default' ? '' : tone}`.trim()}>{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint ? <span className="metric-hint">{hint}</span> : null}
    </article>
  )
}
