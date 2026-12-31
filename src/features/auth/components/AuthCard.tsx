import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'

import { Logo } from '../../../shared/components/Logo'

type AuthCardProps = {
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}

export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  useEffect(() => {
    document.title = `${title} · Prodify`
  }, [title])

  return (
    <main className="auth-shell">
      <section className="auth-card rise" aria-labelledby="auth-heading">
        <Link to="/" aria-label="Back to the Prodify home page">
          <Logo />
        </Link>
        <h1 id="auth-heading">{title}</h1>
        <p className="auth-muted">{description}</p>
        {children}
        <div className="auth-footer">{footer}</div>
      </section>
    </main>
  )
}
