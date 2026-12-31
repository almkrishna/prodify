import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

import { getErrorMessage } from '../../core/api/unwrap'
import { preferenceDependentKeys } from '../../core/constants/queryKeys'
import { useAuth } from '../../features/auth/context/useAuth'
import { settingsService } from '../../features/settings/services/settingsService'
import { useInvalidate } from '../hooks/useInvalidate'
import { browserTimezone, isSameClock } from '../lib/timezone'
import { Banner } from './Banner'
import { useToast } from './toastContext'

const DISMISSED_KEY = 'prodify.timezone-notice.dismissed'

/** Sessions land on the wrong day when the account and the device disagree on the time. */
export function TimezoneNotice() {
  const { user, updateUser } = useAuth()
  const showToast = useToast()
  const invalidate = useInvalidate(preferenceDependentKeys)
  const deviceZone = browserTimezone()
  const [dismissedFor, setDismissedFor] = useState(() => sessionStorage.getItem(DISMISSED_KEY))

  const mutation = useMutation({
    mutationFn: settingsService.updatePreferences,
    onSuccess: async (updated) => {
      updateUser(updated)
      showToast(`Time zone set to ${updated.timezone}.`)
      await invalidate()
    },
    onError: (error) => showToast(getErrorMessage(error), { tone: 'danger' }),
  })

  if (!user || dismissedFor === deviceZone || isSameClock(user.timezone, deviceZone)) return null

  return (
    <Banner
      tone="warning"
      title="Your device is in a different time zone"
      description={`Prodify counts your days in ${user.timezone}, but this device uses ${deviceZone}.`}
      action={
        <div className="chip-row">
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={mutation.isPending}
            onClick={() =>
              mutation.mutate(settingsService.toPreferences(user, { timezone: deviceZone }))
            }
          >
            Use {deviceZone}
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => {
              sessionStorage.setItem(DISMISSED_KEY, deviceZone)
              setDismissedFor(deviceZone)
            }}
          >
            Keep {user.timezone}
          </button>
        </div>
      }
    />
  )
}
