import { useState } from 'react'

import type { ActivityDefaults, ActivityType } from '../types/activity'

/** Type, name and subject, prefilled from the last session until something is typed. */
export function useSessionFields(defaults: ActivityDefaults[]) {
  const [activityType, setActivityType] = useState<ActivityType>('Study')
  const [typed, setTyped] = useState<{ name?: string; subject?: string }>({})
  const preset = defaults.find((item) => item.activity_type === activityType)
  const name = typed.name ?? preset?.activity_name ?? ''
  const subject = typed.subject ?? preset?.subject ?? ''

  return {
    activityType,
    name,
    subject,
    /** Call on focus: a prefill that loads late must not land in a field being typed in. */
    keep: () => setTyped({ name, subject }),
    setActivityType: (type: ActivityType) => {
      setActivityType(type)
      setTyped({})
    },
    setName: (name: string) => setTyped((current) => ({ ...current, name })),
    setSubject: (subject: string) => setTyped((current) => ({ ...current, subject })),
    reset: () => setTyped({}),
  }
}
