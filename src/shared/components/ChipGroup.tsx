import type { KeyboardEvent, ReactNode } from 'react'

export type ChipOption<TValue> = {
  value: TValue
  label: ReactNode
  className?: string
}

type ChipGroupProps<TValue> = {
  label: string
  options: ChipOption<TValue>[]
  value: TValue
  onChange: (value: TValue) => void
  /** Overrides the pill look, e.g. for the weekly target squares. */
  className?: string
  itemClassName?: string
}

const STEP: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
}

/** A radio group that looks like chips: one Tab stop, arrow keys to move. */
export function ChipGroup<TValue extends string | number>({
  label,
  options,
  value,
  onChange,
  className = 'chip-row',
  itemClassName = 'chip',
}: ChipGroupProps<TValue>) {
  const selectedIndex = options.findIndex((option) => option.value === value)

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = STEP[event.key]
    if (!step) return
    event.preventDefault()
    const next = (Math.max(selectedIndex, 0) + step + options.length) % options.length
    const option = options[next]
    if (!option) return
    onChange(option.value)
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
  }

  return (
    <div className={className} role="radiogroup" aria-label={label} onKeyDown={handleKeyDown}>
      {options.map((option, index) => {
        const isSelected = index === selectedIndex
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected || (selectedIndex === -1 && index === 0) ? 0 : -1}
            className={[itemClassName, option.className, isSelected ? 'active' : '']
              .filter(Boolean)
              .join(' ')}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
