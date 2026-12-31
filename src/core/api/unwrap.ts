import { isAxiosError } from 'axios'

import type { ApiResponse } from '../../shared/types/api'

export function unwrapResponse<TData>(response: ApiResponse<TData>): TData {
  if (!response.success) {
    throw new Error(response.message)
  }

  return response.data
}

/** True when the server answered and refused; retrying the same request cannot help. */
export function isClientError(error: unknown): boolean {
  const status = isAxiosError(error) ? error.response?.status : undefined
  return status !== undefined && status >= 400 && status < 500
}

/** Extracts the backend's human-readable message from any thrown error. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      { message?: string; errors?: Record<string, string> } | undefined
    if (data?.errors && Object.keys(data.errors).length > 0) {
      return Object.values(data.errors)[0] ?? fallback
    }
    if (typeof data?.message === 'string' && data.message) {
      return data.message
    }
    if (!error.response) {
      return 'Cannot reach the server. Check that the backend is running, then try again.'
    }
    return fallback
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}
