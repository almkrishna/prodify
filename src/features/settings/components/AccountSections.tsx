import { useMutation } from '@tanstack/react-query'
import { Download, KeyRound, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '../../../core/api/unwrap'
import { PasswordInput } from '../../../shared/components/PasswordInput'
import { SectionHeading } from '../../../shared/components/SectionHeading'
import { useAuth } from '../../auth/context/useAuth'
import { newPasswordSchema } from '../../auth/lib/passwordPolicy'
import type { User } from '../../auth/types/auth'
import { settingsService } from '../services/settingsService'
import { FormStatus } from './FormStatus'

export function ProfileSection({ user }: { user: User }) {
  const { updateUser } = useAuth()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const mutation = useMutation({
    mutationFn: settingsService.updateProfile,
    onSuccess: updateUser,
  })

  return (
    <section className="panel" id="profile">
      <SectionHeading icon={UserRound} title="Profile" />
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          mutation.mutate({ name: name.trim(), email: email.trim() })
        }}
      >
        <div className="form-grid">
          <label>
            Name
            <input
              type="text"
              value={name}
              minLength={2}
              maxLength={100}
              required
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
              required
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
        </div>
        <div className="form-actions">
          <FormStatus mutation={mutation} success="Profile updated." />
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </section>
  )
}

export function PasswordSection() {
  const { applyToken } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [policyError, setPolicyError] = useState<string | null>(null)
  const mutation = useMutation({
    mutationFn: settingsService.changePassword,
    onSuccess: (result) => {
      applyToken(result.access_token)
      setCurrent('')
      setNext('')
    },
  })

  return (
    <section className="panel" id="security">
      <SectionHeading
        icon={KeyRound}
        title="Password"
        description="Changing it signs out every other device immediately."
      />
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          const result = newPasswordSchema.safeParse(next)
          setPolicyError(result.success ? null : (result.error.issues[0]?.message ?? null))
          if (result.success) mutation.mutate({ current_password: current, new_password: next })
        }}
      >
        <div className="form-grid">
          <label>
            Current password
            <PasswordInput
              value={current}
              autoComplete="current-password"
              onChange={(event) => setCurrent(event.target.value)}
            />
          </label>
          <label>
            New password
            <PasswordInput
              value={next}
              autoComplete="new-password"
              placeholder="8+ characters, letters and numbers"
              aria-invalid={Boolean(policyError)}
              onChange={(event) => setNext(event.target.value)}
            />
            {policyError ? <span className="inline-error">{policyError}</span> : null}
          </label>
        </div>
        <div className="form-actions">
          <FormStatus
            mutation={mutation}
            success="Password changed. Other devices have been signed out."
          />
          <button
            type="submit"
            className="btn-primary"
            disabled={mutation.isPending || !current || !next}
          >
            {mutation.isPending ? 'Updating…' : 'Change password'}
          </button>
        </div>
      </form>
    </section>
  )
}

export function DataSection() {
  const jsonMutation = useMutation({ mutationFn: settingsService.downloadJson })
  const csvMutation = useMutation({ mutationFn: settingsService.downloadCsv })
  const error = jsonMutation.error ?? csvMutation.error

  return (
    <section className="panel" id="data">
      <SectionHeading
        icon={Download}
        title="Your data"
        description="JSON holds everything: sessions, goals and recall answers. CSV lists your sessions for a spreadsheet."
      />
      <div className="chip-row">
        <button
          type="button"
          className="btn-secondary"
          disabled={jsonMutation.isPending}
          onClick={() => jsonMutation.mutate()}
        >
          {jsonMutation.isPending ? 'Preparing…' : 'Export JSON'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={csvMutation.isPending}
          onClick={() => csvMutation.mutate()}
        >
          {csvMutation.isPending ? 'Preparing…' : 'Export CSV'}
        </button>
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {getErrorMessage(error)}
        </p>
      ) : null}
    </section>
  )
}

export function DangerSection() {
  const { logout } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const mutation = useMutation({
    mutationFn: settingsService.deleteAccount,
    onSuccess: logout,
  })

  return (
    <section className="panel danger-zone" id="danger">
      <SectionHeading
        icon={Trash2}
        title="Delete account"
        description="Permanently removes your account with every session, goal and recall answer. Export your data first."
      />
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          mutation.mutate({ password, confirmation })
        }}
      >
        <div className="form-grid">
          <label>
            Password
            <PasswordInput
              value={password}
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label>
            Type DELETE to confirm
            <input
              type="text"
              value={confirmation}
              autoComplete="off"
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </label>
        </div>
        <div className="form-actions">
          <FormStatus mutation={mutation} success="Account deleted." />
          <button
            type="submit"
            className="btn-danger"
            disabled={mutation.isPending || confirmation !== 'DELETE' || !password}
          >
            {mutation.isPending ? 'Deleting…' : 'Delete my account'}
          </button>
        </div>
      </form>
    </section>
  )
}
