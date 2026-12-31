import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { z } from 'zod'

import { getErrorMessage } from '../../../core/api/unwrap'
import { PasswordInput } from '../../../shared/components/PasswordInput'
import { AuthCard } from '../components/AuthCard'
import { useAuth } from '../context/useAuth'
import type { LoginInput } from '../types/auth'

const loginSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.').max(72, 'That password is too long.'),
})

type LocationState = { from?: { pathname?: string; search?: string; hash?: string } } | null

export function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) })

  if (isAuthenticated) {
    const from = (location.state as LocationState)?.from
    const target = from?.pathname ? from : '/dashboard'
    return <Navigate to={target} replace />
  }

  async function onSubmit(values: LoginInput) {
    setFormError(null)
    try {
      await login(values)
    } catch (error) {
      setFormError(getErrorMessage(error, 'Invalid email or password.'))
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      description="Pick up where you left off. Track, analyze, improve."
      footer={
        <>
          <span>New to Prodify?</span>
          <Link to="/register">Create an account</Link>
        </>
      }
    >
      <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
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
            autoComplete="current-password"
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
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthCard>
  )
}
