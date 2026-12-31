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
import { Suspense } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'

import { queryKeys } from '../../core/constants/queryKeys'
import { useAuth } from '../../features/auth/context/useAuth'
import { reviewService } from '../../features/review/services/reviewService'
import { TimerIndicator } from '../../features/timer/TimerIndicator'
import { Logo } from './Logo'
import { PageSkeleton } from './PageSkeleton'
import { TimezoneNotice } from './TimezoneNotice'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/activities', label: 'Activities', icon: CalendarCheck },
  { to: '/review', label: 'Improve', icon: Sparkles },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/goals', label: 'Goals', icon: Target },
]

function initials(name: string | undefined) {
  return (name ?? 'P')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function NavLinks({ className, dueCount }: { className: string; dueCount: number }) {
  return NAV_ITEMS.map(({ to, label, icon: Icon }) => (
    <NavLink key={to} to={to} className={className}>
      <Icon size={18} aria-hidden="true" />
      {label}
      {to === '/review' && dueCount > 0 ? (
        <span className="nav-badge">
          {dueCount}
          <span className="sr-only"> recall checks due</span>
        </span>
      ) : null}
    </NavLink>
  ))
}

export function AppLayout() {
  const { logout, user } = useAuth()
  const { pathname } = useLocation()
  const promptsQuery = useQuery({
    queryKey: queryKeys.reviewPrompts,
    queryFn: reviewService.getPrompts,
    staleTime: 60_000,
  })
  const dueCount = promptsQuery.data?.total_due ?? 0

  return (
    <div className="app-shell">
      <a className="skip-link" href="#content">
        Skip to content
      </a>

      <header className="app-nav">
        <div className="app-nav-inner">
          <Link to="/dashboard" aria-label="Prodify dashboard">
            <Logo size={30} />
          </Link>

          <nav className="app-nav-links" aria-label="Primary">
            <NavLinks className="app-nav-link" dueCount={dueCount} />
          </nav>

          <div className="app-nav-user">
            <TimerIndicator />
            <NavLink
              to="/settings"
              className="user-chip"
              aria-label="Settings"
              title={user ? `Settings (${user.email})` : 'Settings'}
            >
              <span className="avatar" aria-hidden="true">
                {initials(user?.name)}
              </span>
              <Settings size={16} aria-hidden="true" />
            </NavLink>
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

      <main className="app-main" id="content" tabIndex={-1}>
        <TimezoneNotice />
        <Suspense fallback={<PageSkeleton />}>
          <div className="page" key={pathname}>
            <Outlet />
          </div>
        </Suspense>
      </main>

      <nav className="tab-bar" aria-label="Primary">
        <NavLinks className="tab-bar-link" dueCount={dueCount} />
      </nav>
    </div>
  )
}
