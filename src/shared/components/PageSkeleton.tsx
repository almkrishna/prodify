/** Placeholder with the rough shape of a page, so content does not jump in. */
export function PageSkeleton() {
  return (
    <div className="page-skeleton" role="status" aria-label="Loading">
      <div className="skeleton" style={{ height: 56, maxWidth: 420 }} />
      <div className="skeleton" style={{ height: 180 }} />
      <div className="skeleton" style={{ height: 120 }} />
      <div className="skeleton" style={{ height: 260 }} />
    </div>
  )
}
