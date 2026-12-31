import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router-dom'

const RELOADED_KEY = 'prodify.reloaded-for-update'

/** A new version replaced the file this tab wanted to load; a reload fetches the new one. */
function isMissingChunk(error: unknown) {
  return (
    error instanceof Error &&
    /dynamically imported module|importing a module script failed|unable to preload/i.test(
      error.message,
    )
  )
}

function Message({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Prodify`
  }, [title])

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <h1>{title}</h1>
        <p className="auth-muted">{text}</p>
        <div className="error-actions">{action}</div>
      </section>
    </main>
  )
}

export function ErrorPage() {
  const error = useRouteError()
  const shouldReload = isMissingChunk(error) && !sessionStorage.getItem(RELOADED_KEY)

  useEffect(() => {
    console.error(error)
    if (shouldReload) {
      sessionStorage.setItem(RELOADED_KEY, '1') // once only: never loop
      window.location.reload()
    }
  }, [error, shouldReload])

  if (shouldReload) return null

  return (
    <Message
      title="Something broke"
      text="This page hit an unexpected error. Your logged sessions are safe on the server."
      action={
        <>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              sessionStorage.removeItem(RELOADED_KEY)
              window.location.reload()
            }}
          >
            Reload the page
          </button>
          <a className="btn-secondary" href="/dashboard">
            Go to the dashboard
          </a>
        </>
      }
    />
  )
}

export function NotFoundPage() {
  return (
    <Message
      title="Page not found"
      text="Nothing lives at this address. The link may be old or mistyped."
      action={
        <Link className="btn-primary" to="/">
          Back to Prodify
        </Link>
      }
    />
  )
}
