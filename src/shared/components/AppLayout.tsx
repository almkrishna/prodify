import { useQuery } from '@tanstack/react-query'
import {
  BarChart3,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
  Target,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'

import { queryKeys } from '../../core/constants/queryKeys'
import { useAuth } from '../../features/auth/context/useAuth'
import { reviewService } from '../../features/review/services/reviewService'
import { Logo } from './Logo'

type AppLayoutProps = {
  children: ReactNode
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/activities', label: 'Activities', icon: CalendarCheck },
  { to: '/review', label: 'Improve', icon: Sparkles, badge: true },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function initials(name: string | undefined) {
  if (!name) return 'P'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function AppLayout({ children }: AppLayoutProps) {
  const { logout, user } = useAuth()
  const promptsQuery = useQuery({
    queryKey: queryKeys.reviewPrompts,
    queryFn: reviewService.getPrompts,
    staleTime: 60_000,
  })
  const dueCount = promptsQuery.data?.total_due ?? 0

  return (
    <div className="app-shell">
      <header className="app-nav">
        <div className="app-nav-inner">
          <Link to="/dashboard" aria-label="Prodify dashboard">
            <Logo size={30} />
          </Link>

          <nav className="app-nav-links" aria-label="Primary">
            {NAV_ITEMS.map(({ to, label, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => `app-nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={16} aria-hidden="true" />
                {label}
                {badge && dueCount > 0 ? (
                  <span className="nav-badge" aria-label={`${dueCount} reviews due`}>
                    {dueCount}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>

          <div className="app-nav-user">
            <span className="user-chip" title={user?.email}>
              <span className="avatar" aria-hidden="true">
                {initials(user?.name)}
              </span>
              {user?.name}
            </span>
            <button
              type="button"
              className="icon-button"
              aria-label="Log out"
              title="Log out"
              onClick={() => void logout()}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">{children}</main>
    </div>
  )
}
