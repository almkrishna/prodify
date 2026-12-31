/* oxlint-disable react/only-export-components -- route table, not a component module */
import { lazy } from 'react'
import { createBrowserRouter } from 'react-router-dom'

import { ProtectedRoute } from '../features/auth/components/ProtectedRoute'
import { ErrorPage, NotFoundPage } from './ErrorPage'
import { RootLayout } from './RootLayout'

const LandingPage = lazy(() =>
  import('../features/landing/pages/LandingPage').then((m) => ({ default: m.LandingPage })),
)
const LoginPage = lazy(() =>
  import('../features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('../features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
const DashboardPage = lazy(() =>
  import('../features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const ActivitiesPage = lazy(() =>
  import('../features/activities/pages/ActivitiesPage').then((m) => ({
    default: m.ActivitiesPage,
  })),
)
const ReviewPage = lazy(() =>
  import('../features/review/pages/ReviewPage').then((m) => ({ default: m.ReviewPage })),
)
const AnalyticsPage = lazy(() =>
  import('../features/analytics/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
)
const GoalsPage = lazy(() =>
  import('../features/goals/pages/GoalsPage').then((m) => ({ default: m.GoalsPage })),
)
const SettingsPage = lazy(() =>
  import('../features/settings/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/activities', element: <ActivitiesPage /> },
          { path: '/review', element: <ReviewPage /> },
          { path: '/analytics', element: <AnalyticsPage /> },
          { path: '/goals', element: <GoalsPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
