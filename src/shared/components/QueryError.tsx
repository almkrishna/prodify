import { getErrorMessage } from '../../core/api/unwrap'
import { EmptyState } from './EmptyState'

type QueryErrorProps = {
  title: string
  error: unknown
  onRetry: () => unknown
}

export function QueryError({ title, error, onRetry }: QueryErrorProps) {
  return (
    <EmptyState
      title={title}
      description={getErrorMessage(error)}
      action={
        <button type="button" className="btn-secondary" onClick={() => void onRetry()}>
          Try again
        </button>
      }
    />
  )
}
