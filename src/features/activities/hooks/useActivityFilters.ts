import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import type { ActivityFilters, ActivityType } from '../types/activity'

const PAGE_SIZE = 20
const FILTER_NAMES = ['type', 'subject', 'date', 'search'] as const

/** Filters live in the address bar, so they survive Back, reload and links from charts. */
export function useActivityFilters() {
  const [params, setParams] = useSearchParams()

  const filters = useMemo<ActivityFilters>(() => {
    const type = params.get('type')
    const date = params.get('date') ?? ''
    return {
      limit: PAGE_SIZE,
      page: Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1),
      type: type === 'Study' || type === 'Coding' ? (type satisfies ActivityType) : '',
      subject: params.get('subject') ?? '',
      search: params.get('search') ?? '',
      date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '',
    }
  }, [params])

  function update(changes: Partial<ActivityFilters>) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('page') // a new filter starts on the first page
        for (const [name, value] of Object.entries(changes)) {
          if (value === undefined || value === '' || (name === 'page' && value === 1)) {
            next.delete(name)
          } else {
            next.set(name, String(value))
          }
        }
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  return {
    filters,
    hasFilters: FILTER_NAMES.some((name) => Boolean(filters[name])),
    update,
    clear: () => setParams({}, { replace: true }),
  }
}
