/** Empty form fields are stored as null, not as empty strings. */
export function emptyToNull(value: string | null | undefined): string | null {
  return value?.trim() || null
}
