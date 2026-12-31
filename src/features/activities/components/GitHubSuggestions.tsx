import { useQuery } from '@tanstack/react-query'
import { GitBranch, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'

import { getErrorMessage } from '../../../core/api/unwrap'
import { queryKeys } from '../../../core/constants/queryKeys'
import { EmptyState } from '../../../shared/components/EmptyState'
import { formatDateLabel } from '../../../shared/lib/format'
import { activityService } from '../services/activityService'
import type { ActivityDraft, GitHubSuggestion } from '../types/activity'

type GitHubSuggestionsProps = {
  githubUsername: string | null
  onLog: (draft: ActivityDraft) => void
}

function toDraft(item: GitHubSuggestion): ActivityDraft {
  const start = item.first_commit_time ?? '09:00'
  let end = item.last_commit_time ?? start
  if (end <= start) {
    const [hours, minutes] = start.split(':').map(Number)
    const next = new Date(2000, 0, 1, hours ?? 9, (minutes ?? 0) + 30)
    end = `${String(next.getHours()).padStart(2, '0')}:${String(next.getMinutes()).padStart(2, '0')}`
  }
  return {
    activity_type: 'Coding',
    activity_name: item.repository.split('/').pop() ?? item.repository,
    activity_date: item.activity_date,
    start_time: start,
    end_time: end,
    notes: item.messages.length
      ? `Commits:\n${item.messages.map((m) => `- ${m}`).join('\n')}`
      : null,
    external_ref: item.external_ref,
    coding: {
      project_name: item.repository,
      repository_url: item.repository_url,
      problems_solved: 0,
    },
  }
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
      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>
              <GitBranch
                size={18}
                style={{ verticalAlign: '-3px', marginRight: 6 }}
                aria-hidden="true"
              />
              Import from GitHub
            </h2>
            <p>Turn your public commits into coding sessions you only have to confirm.</p>
          </div>
        </div>
        <EmptyState
          description="Add your GitHub username in Settings and Prodify will suggest sessions from your recent pushes."
          action={
            <Link className="btn-secondary" to="/settings#integrations">
              Connect GitHub
            </Link>
          }
        />
      </section>
    )
  }

  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <h2>
            <GitBranch
              size={18}
              style={{ verticalAlign: '-3px', marginRight: 6 }}
              aria-hidden="true"
            />
            From GitHub · @{githubUsername}
          </h2>
          <p>
            Public pushes from the last {query.data?.checked_days ?? 14} days. You confirm the time.
          </p>
        </div>
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          aria-label="Refresh GitHub suggestions"
        >
          <RefreshCw size={14} className={query.isFetching ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {query.isLoading ? <div className="skeleton" style={{ height: 72 }} /> : null}
      {query.isError ? (
        <EmptyState
          description={getErrorMessage(query.error, 'GitHub is unavailable right now.')}
        />
      ) : null}
      {query.data && query.data.items.length === 0 ? (
        <EmptyState description="Nothing new to import. Every recent push is already logged." />
      ) : null}

      {query.data && query.data.items.length > 0 ? (
        <div className="gh-list">
          {query.data.items.map((item) => (
            <article className="gh-item" key={item.external_ref}>
              <div>
                <h4 title={item.repository}>{item.repository}</h4>
                <p>
                  {formatDateLabel(item.activity_date, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}
                  {' · '}
                  {item.commit_count} {item.commit_count === 1 ? 'commit' : 'commits'}
                  {item.first_commit_time ? ` · ${item.first_commit_time}` : ''}
                  {item.last_commit_time && item.last_commit_time !== item.first_commit_time
                    ? ` to ${item.last_commit_time}`
                    : ''}
                </p>
                {item.messages.length ? (
                  <ul className="gh-messages">
                    {item.messages.slice(0, 3).map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => onLog(toDraft(item))}
              >
                Log this
              </button>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  )
}
