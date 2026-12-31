import type { ActivityDraft, GitHubSuggestion } from '../types/activity'

const MIN_SESSION_MINUTES = 30
const LAST_MINUTE = 23 * 60 + 59

function toMinutes(clock: string): number {
  const [hours, minutes] = clock.split(':').map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

function toClock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

/**
 * Pushes mark the end of work, not the start, and a single push has no length. Suggest at
 * least half an hour up to the last push; the user confirms the times in the form.
 */
function suggestTimes(item: GitHubSuggestion): { start_time: string; end_time: string } {
  if (!item.first_commit_time) return { start_time: '09:00', end_time: '09:30' }
  const first = toMinutes(item.first_commit_time)
  const last = toMinutes(item.last_commit_time ?? item.first_commit_time)
  const end = Math.min(Math.max(last, MIN_SESSION_MINUTES), LAST_MINUTE)
  return {
    start_time: toClock(Math.min(first, end - MIN_SESSION_MINUTES)),
    end_time: toClock(end),
  }
}

export function toGitHubDraft(item: GitHubSuggestion): ActivityDraft {
  return {
    activity_type: 'Coding',
    activity_name: item.repository.split('/').pop() || item.repository,
    activity_date: item.activity_date,
    ...suggestTimes(item),
    notes: item.messages.length
      ? `Commits:\n${item.messages.map((message) => `- ${message}`).join('\n')}`
      : null,
    external_ref: item.external_ref,
    coding: {
      project_name: item.repository,
      repository_url: item.repository_url,
      problems_solved: 0,
    },
  }
}
