import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { getErrorMessage } from '../../../core/api/unwrap'
import { Logo } from '../../../shared/components/Logo'
import { useAuth } from '../context/useAuth'
import type { RegisterInput } from '../types/auth'

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must contain at least 2 characters.').max(100),
  email: z.email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must contain at least 8 characters.')
    .max(72, 'Password must contain 72 characters or fewer.')
    .refine(
      (value) => !/^\d+$/.test(value) && !/^[A-Za-z]+$/.test(value),
      'Mix letters with numbers or symbols.',
    ),
})

function browserTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
  } catch {
    return undefined
  }
}

export function RegisterPage() {
  const { isAuthenticated, login, register: registerUser } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<RegisterInput>()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  async function onSubmit(values: RegisterInput) {
    setFormError(null)
    const result = registerSchema.safeParse(values)

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const field = issue.path[0]
        if (field === 'name' || field === 'email' || field === 'password') {
          setError(field, { message: issue.message })
        }
      })
      return
    }

    try {
      await registerUser({ ...result.data, timezone: browserTimezone() })
      // Sign the new user straight in; a second form would be friction for nothing.
      await login({ email: result.data.email, password: result.data.password })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setFormError(
        getErrorMessage(error, 'Unable to create this account. Please use a different email.'),
      )
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card rise" aria-labelledby="register-heading">
        <Link to="/" aria-label="Back to the Prodify home page">
          <Logo />
        </Link>
        <h1 id="register-heading">Create your account</h1>
        <p className="auth-muted">
          Free, private, and yours to export any time. Start with one logged session.
        </p>

        <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label>
            Name
            <input
              type="text"
              autoComplete="name"
              placeholder="Ada Lovelace"
              {...register('name')}
            />
            {errors.name?.message ? <span>{errors.name.message}</span> : null}
          </label>

          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              {...register('email')}
            />
            {errors.email?.message ? <span>{errors.email.message}</span> : null}
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              {...register('password')}
            />
            {errors.password?.message ? <span>{errors.password.message}</span> : null}
          </label>

          {formError ? (
            <p className="auth-error" role="alert">
              {formError}
            </p>
          ) : null}

          <button type="submit" className="btn-primary btn-block" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <div className="auth-footer">
          <span>Already have an account?</span>
          <Link to="/login">Sign in</Link>
        </div>
      </section>
    </main>
  )
}
