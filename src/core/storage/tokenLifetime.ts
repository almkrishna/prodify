type TokenTimes = { issuedAt: number; expiresAt: number } // epoch ms

function readTimes(token: string): TokenTimes | null {
  try {
    const encoded = token.split('.')[1] ?? ''
    const payload = JSON.parse(atob(encoded.replace(/-/g, '+').replace(/_/g, '/'))) as {
      iat?: unknown
      exp?: unknown
    }
    if (typeof payload.iat !== 'number' || typeof payload.exp !== 'number') return null
    return { issuedAt: payload.iat * 1000, expiresAt: payload.exp * 1000 }
  } catch {
    return null
  }
}

/** True in the second half of a token's life: time to swap it for a fresh one. */
export function shouldRenewToken(token: string, now = Date.now()): boolean {
  const times = readTimes(token)
  if (!times || now >= times.expiresAt) return false
  return now >= times.issuedAt + (times.expiresAt - times.issuedAt) / 2
}
