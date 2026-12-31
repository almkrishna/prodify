import { describe, expect, it } from 'vitest'

import { shouldRenewToken } from './tokenLifetime'

function token(iat: number, exp: number) {
  return `h.${btoa(JSON.stringify({ iat, exp }))}.s`
}

describe('shouldRenewToken', () => {
  const issued = 1_000
  const jwt = token(issued, issued + 3600)

  it('waits for the second half of the lifetime', () => {
    expect(shouldRenewToken(jwt, (issued + 1799) * 1000)).toBe(false)
    expect(shouldRenewToken(jwt, (issued + 1800) * 1000)).toBe(true)
  })
  it('does not try to renew an expired or unreadable token', () => {
    expect(shouldRenewToken(jwt, (issued + 3600) * 1000)).toBe(false)
    expect(shouldRenewToken('not-a-jwt')).toBe(false)
    expect(shouldRenewToken('a.%%%.c')).toBe(false)
  })
})
