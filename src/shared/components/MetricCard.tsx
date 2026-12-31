import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type MetricCardProps = {
  icon: LucideIcon
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: 'default' | 'coding' | 'success' | 'warning'
}

export function MetricCard({ icon: Icon, label, value, hint, tone = 'default' }: MetricCardProps) {
  return (
    <article className="metric">
      <div className="metric-label">
        <span className={`metric-icon ${tone === 'default' ? '' : tone}`.trim()}>
          <Icon size={16} aria-hidden="true" />
        </span>
        {label}
      </div>
      <strong>{value}</strong>
      <span className="metric-hint">{hint ?? '\u00a0'}</span>
    </article>
  )
}
