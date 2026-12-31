/* oxlint-disable react/only-export-components -- route table, not a component module */
import { lazy } from 'react'
import { Navigate, createBrowserRouter } from 'react-router-dom'

import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'

const LoginPage = lazy(() =>
  import('../features/auth/pages/LoginPage').then((module) => ({ default: module.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('../features/auth/pages/RegisterPage').then((module) => ({
    default: module.RegisterPage,
  })),
)
const DashboardPage = lazy(() =>
  import('../features/dashboard/pages/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
)
const ActivitiesPage = lazy(() =>
  import('../features/activities/pages/ActivitiesPage').then((module) => ({
    default: module.ActivitiesPage,
  })),
)
const GoalsPage = lazy(() =>
  import('../features/goals/pages/GoalsPage').then((module) => ({ default: module.GoalsPage })),
)
const AnalyticsPage = lazy(() =>
  import('../features/analytics/pages/AnalyticsPage').then((module) => ({
    default: module.AnalyticsPage,
  })),
)
const ReviewPage = lazy(() =>
  import('../features/review/pages/ReviewPage').then((module) => ({ default: module.ReviewPage })),
)
const SettingsPage = lazy(() =>
  import('../features/settings/pages/SettingsPage').then((module) => ({
    default: module.SettingsPage,
  })),
)
const LandingPage = lazy(() =>
  import('../features/landing/pages/LandingPage').then((module) => ({
    default: module.LandingPage,
  })),
)

const protectedRoutes: { path: string; element: React.ReactNode }[] = [
  { path: '/dashboard', element: <DashboardPage /> },
  { path: '/activities', element: <ActivitiesPage /> },
  { path: '/review', element: <ReviewPage /> },
  { path: '/goals', element: <GoalsPage /> },
  { path: '/analytics', element: <AnalyticsPage /> },
  { path: '/settings', element: <SettingsPage /> },
]

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  ...protectedRoutes.map(({ path, element }) => ({
    path,
    element: <ProtectedRoute>{element}</ProtectedRoute>,
  })),
  { path: '*', element: <Navigate to="/dashboard" replace /> },
])
