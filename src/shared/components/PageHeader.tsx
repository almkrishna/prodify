import type { ReactNode } from 'react'
import { useEffect } from 'react'

type PageHeaderProps = {
  /** Browser tab title. */
  documentTitle: string
  eyebrow: string
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ documentTitle, eyebrow, title, subtitle, actions }: PageHeaderProps) {
  useEffect(() => {
    document.title = `${documentTitle} · Prodify`
  }, [documentTitle])

  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  )
}
