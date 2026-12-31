import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

/** Returns a function that refetches everything under the given query keys. */
export function useInvalidate(keys: readonly (readonly unknown[])[]) {
  const queryClient = useQueryClient()
  return useCallback(async () => {
    // A first load still on its way would count as the refetch, and bring data from before
    // the change. Drop it, then load again.
    await Promise.all(keys.map((queryKey) => queryClient.cancelQueries({ queryKey })))
    await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
  }, [keys, queryClient])
}
