import { useMutation } from '@tanstack/react-query'
import { CalendarCheck, GitBranch } from 'lucide-react'
import { useMemo, useState } from 'react'

import { preferenceDependentKeys } from '../../../core/constants/queryKeys'
import { ChipGroup } from '../../../shared/components/ChipGroup'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import { useInvalidate } from '../../../shared/hooks/useInvalidate'
import { browserTimezone, knownTimezones } from '../../../shared/lib/timezone'
import { useAuth } from '../../auth/context/useAuth'
import type { User } from '../../auth/types/auth'
import { settingsService } from '../services/settingsService'
import type { PreferencesPayload } from '../types/settings'
import { FormStatus } from './FormStatus'

const TARGETS = [1, 2, 3, 4, 5, 6, 7].map((days) => ({ value: days, label: days }))

/** Saves some preferences and leaves the others as they are stored. */
function useSavePreferences(user: User) {
  const { updateUser } = useAuth()
  const invalidate = useInvalidate(preferenceDependentKeys)
  return useMutation({
    mutationFn: (changes: Partial<PreferencesPayload>) =>
      settingsService.updatePreferences(settingsService.toPreferences(user, changes)),
    onSuccess: async (updated) => {
      updateUser(updated)
      await invalidate()
    },
  })
}

export function ConsistencySection({ user }: { user: User }) {
  const [target, setTarget] = useState(user.weekly_target_days)
  // Null until changed here: the notice at the top of the page can change it too.
  const [chosenTimezone, setChosenTimezone] = useState<string | null>(null)
  const timezone = chosenTimezone ?? user.timezone
  const mutation = useSavePreferences(user)

  const zones = useMemo(
    () => [...new Set([user.timezone, browserTimezone(), 'UTC', ...knownTimezones()])],
    [user.timezone],
  )

  return (
    <section className="panel" id="consistency">
      <SectionHeading
        icon={CalendarCheck}
        title="Consistency target"
        description="How many days a week do you want to show up? Pick a number you can hit in a bad week."
      />
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          mutation.mutate(
            { weekly_target_days: target, timezone },
            { onSuccess: () => setChosenTimezone(null) },
          )
        }}
      >
        <div className="field">
          Days per week
          <ChipGroup
            label="Weekly target days"
            className="target-picker"
            itemClassName="target"
            options={TARGETS}
            value={target}
            onChange={setTarget}
          />
        </div>

        <label>
          Time zone
          <span className="field-hint">Decides which day a session belongs to.</span>
          <select value={timezone} onChange={(event) => setChosenTimezone(event.target.value)}>
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </label>

        <div className="form-actions">
          <FormStatus mutation={mutation} success="Preferences saved." />
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Save preferences'}
          </button>
        </div>
      </form>
    </section>
  )
}

export function GitHubSection({ user }: { user: User }) {
  const [username, setUsername] = useState(user.github_username ?? '')
  const mutation = useSavePreferences(user)

  return (
    <section className="panel" id="integrations">
      <SectionHeading
        icon={GitBranch}
        title="GitHub"
        description="Prodify reads your public pushes and suggests coding sessions to confirm. It needs no token and never sees private repositories."
      />
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          mutation.mutate({ github_username: username.trim() || null })
        }}
      >
        <label>
          GitHub username
          <span className="field-hint">Leave empty to disconnect.</span>
          <input
            type="text"
            value={username}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="octocat"
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <div className="form-actions">
          <FormStatus
            mutation={mutation}
            success={
              user.github_username ? `Connected to @${user.github_username}.` : 'Disconnected.'
            }
          />
          <button type="submit" className="btn-secondary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Save username'}
          </button>
        </div>
      </form>
    </section>
  )
}
