import type { ReactNode } from 'react'

type BannerProps = {
  tone?: 'success' | 'warning' | 'danger' | 'info'
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
}

export function Banner({ tone = 'success', title, description, action }: BannerProps) {
  return (
    <div className={`banner ${tone === 'success' ? '' : tone}`.trim()} role="status">
      <div>
        <strong>{title}</strong>
        {description ? <p>{description}</p> : null}
      </div>
      {action}
    </div>
  )
}
