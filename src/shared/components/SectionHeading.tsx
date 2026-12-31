import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type SectionHeadingProps = {
  title: ReactNode
  description?: ReactNode
  icon?: LucideIcon
  action?: ReactNode
}

export function SectionHeading({ title, description, icon: Icon, action }: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div>
        <h2>
          {Icon ? <Icon size={18} aria-hidden="true" /> : null}
          {title}
        </h2>
        {description ? <p>{description}</p> : null}
      </div>
      {action}
    </div>
  )
}
