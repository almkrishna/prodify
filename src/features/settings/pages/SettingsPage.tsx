import { useMutation } from '@tanstack/react-query'
import { Download, GitBranch, KeyRound, Shield, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getErrorMessage } from '../../../core/api/unwrap'
import { PageHeader } from '../../../shared/components/PageHeader'
import { useAuth } from '../../auth/context/useAuth'
import { settingsService } from '../services/settingsService'

const COMMON_TIMEZONES = [
  'UTC',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Australia/Melbourne',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
]

function browserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return 'UTC'
  }
}

export function SettingsPage() {
  const { user, updateUser, applyToken, logout } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [profileMessage, setProfileMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordMessage, setPasswordMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const [timezone, setTimezone] = useState(user?.timezone ?? 'UTC')
  const [weeklyTarget, setWeeklyTarget] = useState(user?.weekly_target_days ?? 5)
  const [githubUsername, setGithubUsername] = useState(user?.github_username ?? '')
  const [prefsMessage, setPrefsMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const [deletePassword, setDeletePassword] = useState('')
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deleteMessage, setDeleteMessage] = useState<string | null>(null)
  const [exportMessage, setExportMessage] = useState<string | null>(null)

  const profileMutation = useMutation({
    mutationFn: settingsService.updateProfile,
    onSuccess: (updated) => {
      updateUser(updated)
      setProfileMessage({ ok: true, text: 'Profile updated.' })
    },
    onError: (error) => setProfileMessage({ ok: false, text: getErrorMessage(error) }),
  })

  const passwordMutation = useMutation({
    mutationFn: settingsService.changePassword,
    onSuccess: (result) => {
      applyToken(result.access_token)
      setCurrentPassword('')
      setNewPassword('')
      setPasswordMessage({
        ok: true,
        text: 'Password changed. Other devices have been signed out.',
      })
    },
    onError: (error) => setPasswordMessage({ ok: false, text: getErrorMessage(error) }),
  })

  const prefsMutation = useMutation({
    mutationFn: settingsService.updatePreferences,
    onSuccess: (updated) => {
      updateUser(updated)
      setPrefsMessage({ ok: true, text: 'Preferences saved.' })
    },
    onError: (error) => setPrefsMessage({ ok: false, text: getErrorMessage(error) }),
  })

  const exportJsonMutation = useMutation({
    mutationFn: settingsService.downloadJson,
    onError: (error) => setExportMessage(getErrorMessage(error)),
  })
  const exportCsvMutation = useMutation({
    mutationFn: settingsService.downloadCsv,
    onError: (error) => setExportMessage(getErrorMessage(error)),
  })

  const deleteMutation = useMutation({
    mutationFn: settingsService.deleteAccount,
    onSuccess: async () => {
      await logout()
      navigate('/', { replace: true })
    },
    onError: (error) => setDeleteMessage(getErrorMessage(error)),
  })

  const timezoneOptions = Array.from(new Set([browserTimezone(), ...COMMON_TIMEZONES, timezone]))

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Your account"
        subtitle="Consistency target, time zone, integrations, data export and security. Your data is yours; take it with you any time."
      />

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          <a href="#consistency">Consistency</a>
          <a href="#integrations">Integrations</a>
          <a href="#profile">Profile</a>
          <a href="#security">Security</a>
          <a href="#data">Your data</a>
          <a href="#danger">Delete account</a>
        </nav>

        <div>
          <section className="panel settings-section" id="consistency">
            <div className="section-heading">
              <div>
                <h2>Consistency target</h2>
                <p>
                  How many days a week do you want to show up? Research favours a target you can hit
                  on a bad week. Four or five beats seven.
                </p>
              </div>
            </div>
            <form
              className="form"
              onSubmit={(event) => {
                event.preventDefault()
                setPrefsMessage(null)
                prefsMutation.mutate({
                  theme_preference: 'dark',
                  timezone,
                  weekly_target_days: weeklyTarget,
                  github_username: githubUsername.trim() || null,
                })
              }}
            >
              <div className="field">
                Days per week
                <div className="target-picker" role="radiogroup" aria-label="Weekly target days">
                  {[1, 2, 3, 4, 5, 6, 7].map((days) => (
                    <button
                      key={days}
                      type="button"
                      role="radio"
                      aria-checked={weeklyTarget === days}
                      className={weeklyTarget === days ? 'active' : ''}
                      onClick={() => setWeeklyTarget(days)}
                    >
                      {days}
                    </button>
                  ))}
                </div>
              </div>

              <label>
                Time zone{' '}
                <span className="field-hint">used to decide which day a session belongs to</span>
                <select value={timezone} onChange={(event) => setTimezone(event.target.value)}>
                  {timezoneOptions.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </label>

              <div className="form-actions">
                {prefsMessage ? (
                  <p className={prefsMessage.ok ? 'form-success' : 'form-error'} role="status">
                    {prefsMessage.text}
                  </p>
                ) : null}
                <button type="submit" className="btn-primary" disabled={prefsMutation.isPending}>
                  {prefsMutation.isPending ? 'Saving...' : 'Save preferences'}
                </button>
              </div>
            </form>
          </section>

          <section className="panel settings-section" id="integrations">
            <div className="section-heading">
              <div>
                <h2>
                  <GitBranch
                    size={18}
                    style={{ verticalAlign: '-3px', marginRight: 6 }}
                    aria-hidden="true"
                  />
                  GitHub
                </h2>
                <p>
                  Prodify reads your public push events and suggests coding sessions to confirm. No
                  token, no write access, nothing private is read.
                </p>
              </div>
            </div>
            <form
              className="form"
              onSubmit={(event) => {
                event.preventDefault()
                setPrefsMessage(null)
                prefsMutation.mutate({
                  theme_preference: 'dark',
                  timezone,
                  weekly_target_days: weeklyTarget,
                  github_username: githubUsername.trim() || null,
                })
              }}
            >
              <label>
                GitHub username
                <input
                  type="text"
                  value={githubUsername}
                  maxLength={39}
                  autoComplete="off"
                  placeholder="octocat"
                  onChange={(event) => setGithubUsername(event.target.value)}
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="btn-secondary" disabled={prefsMutation.isPending}>
                  {githubUsername ? 'Save username' : 'Clear username'}
                </button>
              </div>
            </form>
          </section>

          <section className="panel settings-section" id="profile">
            <div className="section-heading">
              <div>
                <h2>
                  <UserRound
                    size={18}
                    style={{ verticalAlign: '-3px', marginRight: 6 }}
                    aria-hidden="true"
                  />
                  Profile
                </h2>
              </div>
            </div>
            <form
              className="form"
              onSubmit={(event) => {
                event.preventDefault()
                setProfileMessage(null)
                profileMutation.mutate({ name: name.trim(), email: email.trim() })
              }}
            >
              <div className="form-grid">
                <label>
                  Name
                  <input
                    type="text"
                    value={name}
                    maxLength={100}
                    autoComplete="name"
                    onChange={(event) => setName(event.target.value)}
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    value={email}
                    maxLength={255}
                    autoComplete="email"
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
              </div>
              <div className="form-actions">
                {profileMessage ? (
                  <p className={profileMessage.ok ? 'form-success' : 'form-error'} role="status">
                    {profileMessage.text}
                  </p>
                ) : null}
                <button type="submit" className="btn-primary" disabled={profileMutation.isPending}>
                  {profileMutation.isPending ? 'Saving...' : 'Save profile'}
                </button>
              </div>
            </form>
          </section>

          <section className="panel settings-section" id="security">
            <div className="section-heading">
              <div>
                <h2>
                  <KeyRound
                    size={18}
                    style={{ verticalAlign: '-3px', marginRight: 6 }}
                    aria-hidden="true"
                  />
                  Password
                </h2>
                <p>Changing your password signs out every other device immediately.</p>
              </div>
            </div>
            <form
              className="form"
              onSubmit={(event) => {
                event.preventDefault()
                setPasswordMessage(null)
                passwordMutation.mutate({
                  current_password: currentPassword,
                  new_password: newPassword,
                })
              }}
            >
              <div className="form-grid">
                <label>
                  Current password
                  <input
                    type="password"
                    value={currentPassword}
                    autoComplete="current-password"
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </label>
                <label>
                  New password{' '}
                  <span className="field-hint">8+ characters, letters plus numbers or symbols</span>
                  <input
                    type="password"
                    value={newPassword}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </label>
              </div>
              <div className="form-actions">
                {passwordMessage ? (
                  <p className={passwordMessage.ok ? 'form-success' : 'form-error'} role="status">
                    {passwordMessage.text}
                  </p>
                ) : null}
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={
                    passwordMutation.isPending || !currentPassword || newPassword.length < 8
                  }
                >
                  {passwordMutation.isPending ? 'Updating...' : 'Change password'}
                </button>
              </div>
            </form>
          </section>

          <section className="panel settings-section" id="data">
            <div className="section-heading">
              <div>
                <h2>
                  <Download
                    size={18}
                    style={{ verticalAlign: '-3px', marginRight: 6 }}
                    aria-hidden="true"
                  />
                  Your data
                </h2>
                <p>
                  Download everything you have logged. JSON includes goals; CSV opens in any
                  spreadsheet.
                </p>
              </div>
            </div>
            <div className="chip-row">
              <button
                type="button"
                className="btn-secondary"
                disabled={exportJsonMutation.isPending}
                onClick={() => {
                  setExportMessage(null)
                  exportJsonMutation.mutate()
                }}
              >
                {exportJsonMutation.isPending ? 'Preparing...' : 'Export JSON'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={exportCsvMutation.isPending}
                onClick={() => {
                  setExportMessage(null)
                  exportCsvMutation.mutate()
                }}
              >
                {exportCsvMutation.isPending ? 'Preparing...' : 'Export CSV'}
              </button>
            </div>
            {exportMessage ? (
              <p className="form-error" role="alert" style={{ marginTop: 12 }}>
                {exportMessage}
              </p>
            ) : null}
            <div className="kv" style={{ marginTop: 18 }}>
              <span>
                <Shield
                  size={14}
                  style={{ verticalAlign: '-2px', marginRight: 6 }}
                  aria-hidden="true"
                />
                Privacy
              </span>
              <strong>
                Prodify stores only what you log. Analytics are computed on request and never sold
                or shared.
              </strong>
            </div>
          </section>

          <section className="panel settings-section danger-zone" id="danger">
            <div className="section-heading">
              <div>
                <h2>
                  <Trash2
                    size={18}
                    style={{ verticalAlign: '-3px', marginRight: 6 }}
                    aria-hidden="true"
                  />
                  Delete account
                </h2>
                <p>
                  Permanently removes your account and every session, goal and review. Export first.
                </p>
              </div>
            </div>
            <form
              className="form"
              onSubmit={(event) => {
                event.preventDefault()
                setDeleteMessage(null)
                deleteMutation.mutate({
                  password: deletePassword,
                  confirmation: deleteConfirmation,
                })
              }}
            >
              <div className="form-grid">
                <label>
                  Password
                  <input
                    type="password"
                    value={deletePassword}
                    autoComplete="current-password"
                    onChange={(event) => setDeletePassword(event.target.value)}
                  />
                </label>
                <label>
                  Type DELETE to confirm
                  <input
                    type="text"
                    value={deleteConfirmation}
                    autoComplete="off"
                    onChange={(event) => setDeleteConfirmation(event.target.value)}
                  />
                </label>
              </div>
              <div className="form-actions">
                {deleteMessage ? (
                  <p className="form-error" role="alert">
                    {deleteMessage}
                  </p>
                ) : null}
                <button
                  type="submit"
                  className="btn-danger"
                  disabled={
                    deleteMutation.isPending || deleteConfirmation !== 'DELETE' || !deletePassword
                  }
                >
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete my account'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </>
  )
}
