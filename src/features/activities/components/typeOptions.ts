import type { ChipOption } from '../../../shared/components/ChipGroup'
import type { ActivityType } from '../types/activity'

export const TYPE_OPTIONS: ChipOption<ActivityType>[] = [
  { value: 'Study', label: 'Study', className: 'chip-study' },
  { value: 'Coding', label: 'Coding', className: 'chip-coding' },
]
