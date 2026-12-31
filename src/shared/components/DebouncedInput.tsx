import type { ComponentProps } from 'react'
import { useEffect, useRef, useState } from 'react'

type DebouncedInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string
  onValueChange: (value: string) => void
  delay?: number
}

/** Reports a value once typing pauses, so a filter does not send a request per key. */
export function DebouncedInput({
  value,
  onValueChange,
  delay = 300,
  ...props
}: DebouncedInputProps) {
  const [draft, setDraft] = useState(value)
  const reported = useRef(value)
  const report = useRef(onValueChange)

  useEffect(() => {
    report.current = onValueChange
  })

  // Follow changes made elsewhere, such as "Clear filters".
  useEffect(() => {
    if (value !== reported.current) {
      reported.current = value
      setDraft(value)
    }
  }, [value])

  useEffect(() => {
    if (draft === reported.current) return
    const id = window.setTimeout(() => {
      reported.current = draft
      report.current(draft)
    }, delay)
    return () => window.clearTimeout(id)
  }, [delay, draft])

  return <input {...props} value={draft} onChange={(event) => setDraft(event.target.value)} />
}
