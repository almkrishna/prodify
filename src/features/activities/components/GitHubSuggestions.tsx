import { useQuery } from '@tanstack/react-query'
import { GitBranch, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import { formatDateLabel, pluralize } from '../../../shared/lib/format'
import { toGitHubDraft } from '../lib/githubDraft'
import { activityService } from '../services/activityService'
import type { ActivityDraft, GitHubSuggestion } from '../types/activity'

type GitHubSuggestionsProps = {
  githubUsername: string | null
  onLog: (draft: ActivityDraft) => void
}

function describe(item: GitHubSuggestion): string {
  const { first_commit_time: first, last_commit_time: last } = item
  const amount = item.commit_count
    ? pluralize(item.commit_count, 'commit')
    : pluralize(item.push_count, 'push', 'pushes')
  const time = first && last && last !== first ? `${first} to ${last}` : first
  const day = formatDateLabel(item.activity_date, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
  return [day, amount, time].filter(Boolean).join(' · ')
}

export function GitHubSuggestions({ githubUsername, onLog }: GitHubSuggestionsProps) {
  const query = useQuery({
    queryKey: queryKeys.githubSuggestions,
    queryFn: activityService.getGitHubSuggestions,
    enabled: Boolean(githubUsername),
    staleTime: 5 * 60_000,
    retry: false,
  })

  if (!githubUsername) {
    return (
      <section className="panel hint-row">
        <GitBranch size={20} aria-hidden="true" />
        <p>
          <strong>Import from GitHub.</strong> Turn your public pushes into coding sessions you only
          have to confirm.
        </p>
        <Link className="btn-secondary btn-sm" to="/settings#integrations">
          Connect GitHub
        </Link>
      </section>
    )
  }

  const items = query.data?.items ?? []

  return (
    <section className="panel">
      <SectionHeading
        icon={GitBranch}
        title={`From GitHub · @${githubUsername}`}
        description={`Public pushes from the last ${query.data?.checked_days ?? 14} days. You confirm the time.`}
        action={
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
          >
            <RefreshCw
              size={14}
              className={query.isFetching ? 'animate-spin' : ''}
              aria-hidden="true"
            />
            Refresh
          </button>
        }
      />

      {query.isLoading ? <div className="skeleton" style={{ height: 72 }} /> : null}
      {query.isError ? (
        <EmptyState
          description={getErrorMessage(query.error, 'GitHub is unavailable right now.')}
        />
      ) : null}
      {query.data && items.length === 0 ? (
        <EmptyState description="Nothing new to import. Every recent push is already logged." />
      ) : null}

      <div className="item-list">
        {items.map((item) => (
          <article className="item gh-item" key={item.external_ref}>
            <div>
              <h3 title={item.repository}>{item.repository}</h3>
              <p>{describe(item)}</p>
              {item.messages.length ? (
                <ul className="gh-messages">
                  {item.messages.slice(0, 3).map((message, index) => (
                    <li key={`${index}-${message}`}>{message}</li>
                  ))}
                </ul>
              ) : null}
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm"
              aria-label={`Log ${item.repository} on ${item.activity_date}`}
              onClick={() => onLog(toGitHubDraft(item))}
            >
              Log this
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
