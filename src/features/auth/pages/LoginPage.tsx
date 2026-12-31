import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'

import { getErrorMessage } from '../../../core/api/unwrap'
import { Logo } from '../../../shared/components/Logo'
import { useAuth } from '../context/useAuth'
import type { LoginInput } from '../types/auth'

const loginSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(72, 'Password must contain 72 characters or fewer.'),
})

type LocationState = {
  from?: {
    pathname?: string
  }
}

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<LoginInput>()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const redirectTo = (location.state as LocationState | null)?.from?.pathname || '/dashboard'

  async function onSubmit(values: LoginInput) {
    setFormError(null)
    const result = loginSchema.safeParse(values)

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const field = issue.path[0]
        if (field === 'email' || field === 'password') {
          setError(field, { message: issue.message })
        }
      })
      return
    }

    try {
      await login(result.data)
      navigate(redirectTo, { replace: true })
    } catch (error) {
      setFormError(getErrorMessage(error, 'Invalid email or password.'))
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card rise" aria-labelledby="login-heading">
        <Link to="/" aria-label="Back to the Prodify home page">
          <Logo />
        </Link>
        <h1 id="login-heading">Welcome back</h1>
        <p className="auth-muted">Pick up where you left off. Track, analyze, improve.</p>

        <form className="auth-form" onSubmit={handleSubmit(onSubmit)} noValidate>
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
            <input type="password" autoComplete="current-password" {...register('password')} />
            {errors.password?.message ? <span>{errors.password.message}</span> : null}
          </label>

          {formError ? (
            <p className="auth-error" role="alert">
              {formError}
            </p>
          ) : null}

          <button type="submit" className="btn-primary btn-block" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="auth-footer">
          <span>New to Prodify?</span>
          <Link to="/register">Create an account</Link>
        </div>
      </section>
    </main>
  )
}
