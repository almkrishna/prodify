import { describe, expect, it } from 'vitest'

import type { GitHubSuggestion } from '../types/activity'
import { toGitHubDraft } from './githubDraft'

function draft(first: string | null, last: string | null, messages: string[] = []) {
  const item: GitHubSuggestion = {
    external_ref: 'github:octocat/hello@2026-01-02',
    repository: 'octocat/hello',
    repository_url: 'https://github.com/octocat/hello',
    activity_date: '2026-01-02',
    push_count: 1,
    commit_count: messages.length,
    messages,
    first_commit_time: first,
    last_commit_time: last,
  }
  const { start_time, end_time, notes, activity_name } = toGitHubDraft(item)
  return { start_time, end_time, notes, activity_name }
}

describe('toGitHubDraft', () => {
  it('keeps the span between the first and last push', () => {
    expect(draft('09:00', '11:30')).toMatchObject({ start_time: '09:00', end_time: '11:30' })
  })
  it('gives a single push half an hour before it', () => {
    expect(draft('14:20', '14:20')).toMatchObject({ start_time: '13:50', end_time: '14:20' })
  })
  it('stays inside the day at both ends', () => {
    expect(draft('23:59', '23:59')).toMatchObject({ start_time: '23:29', end_time: '23:59' })
    expect(draft('00:05', '00:05')).toMatchObject({ start_time: '00:00', end_time: '00:30' })
  })
  it('lists commit messages as notes and names the session after the repository', () => {
    expect(draft(null, null, ['Add README', 'Fix typo'])).toEqual({
      start_time: '09:00',
      end_time: '09:30',
      notes: 'Commits:\n- Add README\n- Fix typo',
      activity_name: 'hello',
    })
  })
})
