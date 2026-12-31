import { describe, expect, it } from 'vitest'

import { newPasswordSchema } from './passwordPolicy'

const isAccepted = (value: string) => newPasswordSchema.safeParse(value).success

describe('newPasswordSchema', () => {
  it('accepts mixed passwords', () => {
    expect(isAccepted('correct-horse')).toBe(true)
    expect(isAccepted('abcdefg1')).toBe(true)
  })
  it('rejects what the server would reject', () => {
    expect(isAccepted('short1')).toBe(false)
    expect(isAccepted('onlyletters')).toBe(false)
    expect(isAccepted('1234567890')).toBe(false)
    expect(isAccepted(' padded-1')).toBe(false)
    expect(isAccepted(`${'é'.repeat(40)}1`)).toBe(false) // 81 bytes
  })
})
