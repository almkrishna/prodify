import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useState } from 'react'

import { isClientError } from '../core/api/unwrap'
import { AuthProvider } from '../features/auth/context/AuthContext'
import { ToastProvider } from '../shared/components/ToastProvider'

type AppProvidersProps = {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // The API often runs on this computer, so "no internet" must not pause requests.
            networkMode: 'always',
            retry: (failureCount, error) => failureCount < 1 && !isClientError(error),
            staleTime: 30_000,
          },
          mutations: { networkMode: 'always' },
        },
      }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>{children}</AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
