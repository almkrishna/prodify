import { Eye, EyeOff } from 'lucide-react'
import type { ComponentProps } from 'react'
import { useState } from 'react'

export function PasswordInput(props: Omit<ComponentProps<'input'>, 'type'>) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <span className="password-input">
      <input {...props} type={isVisible ? 'text' : 'password'} />
      <button
        type="button"
        aria-label={isVisible ? 'Hide characters' : 'Show characters'}
        aria-pressed={isVisible}
        onClick={() => setIsVisible((current) => !current)}
      >
        {isVisible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </span>
  )
}
