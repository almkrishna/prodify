import type { ReactNode } from 'react'

type BannerProps = {
  tone?: 'warning' | 'danger' | 'info'
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
}

export function Banner({ tone = 'info', title, description, action }: BannerProps) {
  return (
    <div className={`banner ${tone}`} role="status">
      <div>
        <strong>{title}</strong>
        {description ? <p>{description}</p> : null}
      </div>
      {action}
    </div>
  )
}
