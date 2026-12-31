import { z } from 'zod'

const MAX_PASSWORD_BYTES = 72 // bcrypt's limit; accented letters and emoji take several bytes

/** Mirrors validate_password_strength in backend/app/core/security.py. */
export const newPasswordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .refine(
    (value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES,
    'That password is too long.',
  )
  .refine((value) => value.trim() === value, 'Remove the space at the start or end.')
  .refine(
    (value) => !/^\p{L}+$/u.test(value) && !/^\p{N}+$/u.test(value),
    'Mix letters with numbers or symbols.',
  )
