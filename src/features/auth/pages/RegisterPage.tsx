import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate } from 'react-router-dom'
import { z } from 'zod'

import { getErrorMessage } from '../../../core/api/unwrap'
import { PasswordInput } from '../../../shared/components/PasswordInput'
import { browserTimezone } from '../../../shared/lib/timezone'
import { AuthCard } from '../components/AuthCard'
import { useAuth } from '../context/useAuth'
import { newPasswordSchema } from '../lib/passwordPolicy'

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must contain at least 2 characters.').max(100),
  email: z.email('Enter a valid email address.'),
  password: newPasswordSchema,
})

type RegisterForm = z.infer<typeof registerSchema>

export function RegisterPage() {
  const { isAuthenticated, login, register: registerUser } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) })

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  async function onSubmit(values: RegisterForm) {
    setFormError(null)
    try {
      await registerUser({ ...values, timezone: browserTimezone() })
      // Sign the new user straight in; a second form would be friction for nothing.
      await login({ email: values.email, password: values.password })
    } catch (error) {
      setFormError(getErrorMessage(error, 'Unable to create this account.'))
    }
  }

  return (
    <AuthCard
      title="Create your account"
      description="Free, private, and yours to export any time. Start with one logged session."
      footer={
        <>
          <span>Already have an account?</span>
          <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <label>
          Name
          <input
            type="text"
            autoComplete="name"
            placeholder="Ada Lovelace"
            aria-invalid={Boolean(errors.name)}
            {...register('name')}
          />
          {errors.name ? <span className="inline-error">{errors.name.message}</span> : null}
        </label>

        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
          {errors.email ? <span className="inline-error">{errors.email.message}</span> : null}
        </label>

        <label>
          Password
          <PasswordInput
            autoComplete="new-password"
            placeholder="8+ characters, letters and numbers"
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          {errors.password ? <span className="inline-error">{errors.password.message}</span> : null}
        </label>

        {formError ? (
          <p className="form-error" role="alert">
            {formError}
          </p>
        ) : null}

        <button type="submit" className="btn-primary btn-block" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthCard>
  )
}
