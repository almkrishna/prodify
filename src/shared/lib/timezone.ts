export function browserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

/** Every zone the browser knows, or none on browsers without the list. */
export function knownTimezones(): string[] {
  try {
    return Intl.supportedValuesOf('timeZone')
  } catch {
    return []
  }
}

function wallClock(timeZone: string, moment: Date): string | null {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(moment)
  } catch {
    return null
  }
}

/**
 * Whether two zones show the same time right now. Comparing names would nag about
 * aliases such as Asia/Calcutta and Asia/Kolkata.
 */
export function isSameClock(first: string, second: string, moment = new Date()): boolean {
  if (first === second) return true
  const clock = wallClock(first, moment)
  return clock !== null && clock === wallClock(second, moment)
}
