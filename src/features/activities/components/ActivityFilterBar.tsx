import { Search, X } from 'lucide-react'

import { DebouncedInput } from '../../../shared/components/DebouncedInput'
import { Suggestions } from '../../../shared/components/Suggestions'
import { useVocabulary } from '../hooks/useVocabulary'
import type { ActivityFilters, ActivityType } from '../types/activity'

type ActivityFilterBarProps = {
  filters: ActivityFilters
  hasFilters: boolean
  onChange: (changes: Partial<ActivityFilters>) => void
  onClear: () => void
}

export function ActivityFilterBar({
  filters,
  hasFilters,
  onChange,
  onClear,
}: ActivityFilterBarProps) {
  const { subjects } = useVocabulary()

  return (
    <div className="activity-toolbar form" role="search" aria-label="Filter sessions">
      <label className="search-field">
        Search
        <Search size={16} aria-hidden="true" />
        <DebouncedInput
          type="search"
          value={filters.search ?? ''}
          placeholder="Name, topic, takeaway, notes"
          maxLength={100}
          onValueChange={(search) => onChange({ search })}
        />
      </label>

      <label>
        Subject
        <DebouncedInput
          type="text"
          value={filters.subject ?? ''}
          placeholder="Any"
          maxLength={100}
          list="filter-subjects"
          onValueChange={(subject) => onChange({ subject })}
        />
        <Suggestions id="filter-subjects" values={subjects} />
      </label>

      <label>
        Type
        <select
          value={filters.type ?? ''}
          onChange={(event) => onChange({ type: event.target.value as ActivityType | '' })}
        >
          <option value="">Any</option>
          <option value="Study">Study</option>
          <option value="Coding">Coding</option>
        </select>
      </label>

      <label>
        Date
        <input
          type="date"
          value={filters.date ?? ''}
          onChange={(event) => onChange({ date: event.target.value })}
        />
      </label>

      <button type="button" className="btn-ghost" disabled={!hasFilters} onClick={onClear}>
        <X size={15} aria-hidden="true" />
        Clear
      </button>
    </div>
  )
}
