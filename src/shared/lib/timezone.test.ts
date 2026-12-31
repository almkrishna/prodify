import { describe, expect, it } from 'vitest'

import { isSameClock } from './timezone'

describe('isSameClock', () => {
  const winter = new Date('2026-01-15T12:00:00Z')

  it('treats aliases and zones with the same offset as equal', () => {
    expect(isSameClock('Asia/Calcutta', 'Asia/Kolkata', winter)).toBe(true)
    expect(isSameClock('Australia/Sydney', 'Australia/Melbourne', winter)).toBe(true)
  })
  it('spots a different clock', () => {
    expect(isSameClock('UTC', 'Asia/Kolkata', winter)).toBe(false)
  })
  it('never matches an unknown zone', () => {
    expect(isSameClock('Mars/Olympus', 'UTC', winter)).toBe(false)
  })
})
