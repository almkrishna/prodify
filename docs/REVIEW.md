# Prodify Final Repository Review

Date: 2026-07-06

Scope: Full repository review only. No source code changes were made.

This review covers:

- Dead code
- Unused dependencies
- Duplicate files/components/logic
- Architecture violations
- SOLID violations
- Security concerns
- Performance concerns
- Bundle optimization opportunities
- Database improvements

Verification commands run during review:

```powershell
npm.cmd run build
npm.cmd run typecheck
npm.cmd run lint
backend\.venv\Scripts\python.exe -m ruff check backend\app backend\alembic
backend\.venv\Scripts\python.exe -m compileall -q backend\app backend\alembic
```

Current result:

- Frontend build passes.
- Frontend typecheck passes.
- Frontend lint passes.
- Backend Ruff check passes.
- Backend Python compile check passes.
- Vite build emits a bundle-size warning.

---

# 1. Executive Review

The repository is in a solid intermediate state. The core product foundation is coherent:

- Feature-based architecture is mostly respected.
- Backend follows Router -> Service -> Repository -> Database.
- Frontend uses feature folders, service modules, TanStack Query, and protected routes.
- Authentication, Activities, Coding Details, Dashboard, and Goals are implemented.
- Dashboard and goal progress use real backend data.
- There is no evidence of fake dashboard statistics or random/mock productivity data.

The main risks are not correctness-breaking yet, but they should be addressed before Analytics, production deployment, or public release:

1. Bundle size is already above Vite's warning threshold.
2. Several installed frontend dependencies are unused.
3. Goal progress logic is duplicated between `goals` and `dashboard`.
4. API error handling is not normalized globally.
5. Auth is access-token-only and stores JWT in localStorage.
6. Date/streak logic uses server date, not user timezone.
7. Goals are hard deleted while activities are soft deleted.
8. There are no automated tests.
9. Database migrations have not been validated against a live MySQL instance in this workspace.
10. Frontend CSS is centralized in one large `src/index.css`, which will become harder to maintain.

---

# 2. Dead Code

## 2.1 `src/core/constants/queryKeys.ts`

File:

```text
src/core/constants/queryKeys.ts
```

Current content:

```ts
export const queryKeys = {
  health: ['health'],
} as const
```

Issue:

- The exported `queryKeys` object is not imported anywhere.
- There is no health query currently implemented on frontend.

Recommendation:

- Either remove the file until query keys are centralized, or expand it and migrate hardcoded query keys into it.

Current hardcoded query keys include:

- `['activities']`
- `['dashboard']`
- `['goals']`

Better future shape:

```ts
export const queryKeys = {
  auth: {
    me: ['auth', 'me'],
  },
  dashboard: {
    root: ['dashboard'],
  },
  activities: {
    root: ['activities'],
    list: (filters) => ['activities', filters],
  },
  goals: {
    root: ['goals'],
    list: (status) => ['goals', status],
  },
} as const
```

## 2.2 `src/shared/lib/utils.ts`

File:

```text
src/shared/lib/utils.ts
```

Current purpose:

- Exports `cn(...)`, a Tailwind class merge helper.

Issue:

- It is not used anywhere in the current codebase.
- It depends on `clsx` and `tailwind-merge`, which are therefore only indirectly "used" by an unused helper.

Recommendation:

- Keep it only if shadcn/ui adoption is imminent.
- Otherwise remove it and remove `clsx` / `tailwind-merge`.

## 2.3 `backend/app/core/exceptions.py`

File:

```text
backend/app/core/exceptions.py
```

Current content:

```py
class ProdifyError(Exception):
    """Base exception for application-level errors."""
```

Issue:

- `ProdifyError` is not used.
- No global exception handler is implemented.

Recommendation:

- Either implement structured exception handling around it, or remove until needed.

## 2.4 `backend/app/core/logging.py`

File:

```text
backend/app/core/logging.py
```

Current content:

```py
def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)
```

Issue:

- `get_logger` is not used.
- Logging strategy is not implemented beyond this helper.

Recommendation:

- Keep only if logging will be added soon.
- Otherwise remove or expand into real logging configuration.

## 2.5 `GoalService.get_dashboard_progress`

File:

```text
backend/app/modules/goals/service.py
```

Issue:

- Method `get_dashboard_progress` is not called anywhere.
- Dashboard calculates goal progress independently inside `DashboardService`.

Risk:

- This creates two potential definitions of dashboard goal progress.

Recommendation:

- Remove unused method or make Dashboard depend on a shared goal-progress calculation service.

## 2.6 Empty `.gitkeep` Folders

Files:

```text
src/core/hooks/.gitkeep
src/shared/assets/.gitkeep
src/shared/components/.gitkeep
```

Issue:

- These are intentionally empty scaffolding folders.
- Not harmful, but they are currently unused.

Recommendation:

- Acceptable as architecture placeholders.
- Remove only if the project wants zero empty folders.

---

# 3. Unused Dependencies

## 3.1 `framer-motion`

Package:

```json
"framer-motion": "^12.42.2"
```

Issue:

- No imports found in `src`.
- It was part of the planned UI/UX stack, but current app does not use it.

Recommendation:

- Remove now to reduce install size, or keep only if Landing Page animations are next.

## 3.2 `class-variance-authority`

Package:

```json
"class-variance-authority": "^0.7.1"
```

Issue:

- No `cva` usage found.
- Usually useful with shadcn/ui component variants, but no shadcn components exist yet.

Recommendation:

- Remove until a real component system is introduced.

## 3.3 `clsx` and `tailwind-merge`

Packages:

```json
"clsx": "^2.1.1"
"tailwind-merge": "^3.6.0"
```

Issue:

- Used only by `src/shared/lib/utils.ts`.
- That helper itself is unused.

Recommendation:

- If `cn()` will be used by future shadcn/ui components, keep.
- Otherwise remove both dependencies and `utils.ts`.

## 3.4 `react-hook-form`

Package:

```json
"react-hook-form": "^7.81.0"
```

Status:

- Used in auth pages only:
  - `LoginPage.tsx`
  - `RegisterPage.tsx`

Concern:

- Activities and Goals forms use native `FormData` + Zod instead.
- This creates inconsistent form architecture.

Recommendation:

- Either standardize all forms on React Hook Form + Zod or remove React Hook Form and use the current native form pattern everywhere.

Do not mix form strategies long term unless there is a deliberate reason.

## 3.5 `recharts`

Package:

```json
"recharts": "^3.9.2"
```

Status:

- Used by `DashboardPage.tsx`.

Concern:

- It contributes to the large bundle warning.

Recommendation:

- Keep temporarily if Dashboard chart remains.
- Before implementing Analytics, decide whether to:
  - lazy load chart-heavy routes using Recharts, or
  - migrate to Apache ECharts and lazy load it.

---

# 4. Duplicate Files, Components, and Logic

## 4.1 Duplicate `unwrapResponse` Logic

Files:

```text
src/features/auth/services/authService.ts
src/features/activities/services/activityService.ts
src/features/dashboard/services/dashboardService.ts
src/features/goals/services/goalService.ts
```

Issue:

Each file defines its own:

```ts
function unwrapResponse<TData>(response: ApiResponse<TData>): TData
```

Risk:

- If API envelope changes, every service must be updated.
- Error handling is duplicated and minimal.

Recommendation:

- Move `unwrapResponse` into shared frontend API utilities.

Possible location:

```text
src/core/api/unwrapResponse.ts
```

## 4.2 Duplicate Goal Progress Logic

Files:

```text
backend/app/modules/goals/service.py
backend/app/modules/dashboard/service.py
backend/app/modules/dashboard/repository.py
backend/app/modules/goals/repository.py
```

Issue:

Goal progress is calculated in `GoalService`, while dashboard goal progress is calculated separately in `DashboardService`.

Risk:

- Future changes to goal progress rules can diverge.
- `GoalService.get_dashboard_progress` exists but is unused.

Recommendation:

- Extract a shared backend goal-progress calculator.

Possible design:

```text
backend/app/modules/goals/progress.py
```

or keep inside `GoalService` and have Dashboard call it through a clear dependency.

## 4.3 Duplicate Activity Total Queries

Files:

```text
backend/app/modules/goals/repository.py
backend/app/modules/dashboard/repository.py
```

Issue:

Both repositories calculate:

- total activity minutes
- total sessions
- total problems solved

Risk:

- Duplicate SQL can drift.
- More maintenance as Analytics adds similar aggregations.

Recommendation:

- Create shared read-side aggregation helpers once Analytics begins.
- Be careful not to create premature abstraction before Analytics shapes are known.

## 4.4 Frontend Form Patterns Are Duplicated but Not Shared

Files:

```text
src/features/activities/components/ActivityForm.tsx
src/features/activities/components/CodingDetailsCard.tsx
src/features/goals/components/GoalForm.tsx
src/features/auth/pages/LoginPage.tsx
src/features/auth/pages/RegisterPage.tsx
```

Issue:

- Similar validation/error/submit patterns are repeated.
- Auth uses React Hook Form.
- Activities/Goals use native `FormData`.

Recommendation:

- Standardize form handling before adding Settings and Analytics filters.
- Avoid building a large custom form abstraction too early, but choose one form strategy.

## 4.5 No Duplicate Components Found

No exact duplicate component files were found. The component duplication is mostly behavioral/form logic, not file duplication.

---

# 5. Architecture Violations

## 5.1 Frontend CSS Is Centralized in `src/index.css`

File:

```text
src/index.css
```

Issue:

- All auth, app shell, activities, coding details, dashboard, and goals styles live in one global CSS file.
- This is starting to violate feature-based organization.

Risk:

- Future Analytics and Landing Page will make this file large and fragile.
- Global class names can collide.
- Feature styling is harder to delete or refactor.

Recommendation:

- Split CSS by feature or move to Tailwind utility-based components.

Options:

1. Feature CSS files:

```text
src/features/activities/activities.css
src/features/dashboard/dashboard.css
src/features/goals/goals.css
```

2. Component-scoped styling if the project later chooses CSS modules.

3. Proper shared UI components with variants.

## 5.2 Dashboard Knows Goal Progress Internals

Files:

```text
backend/app/modules/dashboard/service.py
backend/app/modules/dashboard/repository.py
```

Issue:

- Dashboard directly queries active goals and calculates goal completion.
- Goal progress belongs conceptually to Goals.

Risk:

- Business rule duplication.
- Dashboard becomes a cross-feature service with too much knowledge.

Recommendation:

- Dashboard can orchestrate summary data, but goal progress calculation should be delegated to a goals-specific service/helper.

## 5.3 Activity and CodingDetails Models Share One File

File:

```text
backend/app/modules/activities/models.py
```

Issue:

- `CodingDetails` model lives in the Activities module, while the coding details feature has its own backend module.

Why it happened:

- It enables relationship mapping between `Activity` and `CodingDetails`.

Concern:

- The coding_details feature is not fully self-owned because its model is in another feature.

Recommendation:

- This is acceptable for now because the relationship is tightly coupled.
- If more coding-specific tables appear, consider moving coding models to `coding_details/models.py` and importing relationships carefully.

## 5.4 Missing Global Error Handling

Files:

```text
backend/app/core/exceptions.py
backend/app/shared/schemas.py
```

Issue:

- Shared error response schemas exist, but FastAPI exception handlers are not implemented.
- Routers raise `HTTPException` directly.
- Validation errors likely return FastAPI default shape, not documented shape.

Recommendation:

- Add global exception handlers in `core/exceptions.py`.
- Register them in `main.py`.

## 5.5 Frontend Route Loading Is Eager

File:

```text
src/app/router.tsx
```

Issue:

- All pages are imported eagerly.
- Dashboard imports Recharts eagerly.

Risk:

- Large initial bundle.

Recommendation:

- Use route-level lazy loading.

---

# 6. SOLID and Maintainability Concerns

## 6.1 Single Responsibility: DashboardService Does Too Much

File:

```text
backend/app/modules/dashboard/service.py
```

Current responsibilities:

- Today's metrics.
- Streak calculation.
- Mini chart shaping.
- Goal progress summary.
- Unit conversion.

Concern:

- It is still manageable, but Analytics will make this pattern risky if copied.

Recommendation:

- Extract reusable calculations before Analytics:
  - `StreakCalculator`
  - `GoalProgressCalculator`
  - dashboard orchestration service

## 6.2 Single Responsibility: GoalsPage Is Large

File:

```text
src/features/goals/pages/GoalsPage.tsx
```

Issue:

- Page contains:
  - query logic
  - mutation logic
  - summary cards
  - form panel
  - list rendering
  - goal card rendering
  - formatting logic

Recommendation:

- Split into:
  - `GoalSummaryCards`
  - `GoalCard`
  - `GoalList`
  - `GoalToolbar`

Current state is acceptable but will become harder to maintain.

## 6.3 Single Responsibility: ActivitiesPage Is Large

File:

```text
src/features/activities/pages/ActivitiesPage.tsx
```

Issue:

- Page contains timeline rendering, filters, mutations, activity cards, and coding details integration.

Recommendation:

- Split into:
  - `ActivityToolbar`
  - `ActivityTimeline`
  - `ActivityTimelineItem`
  - keep `CodingDetailsCard` separate

## 6.4 Open/Closed: Goal Progress Is Not Extensible

Files:

```text
backend/app/modules/goals/service.py
backend/app/modules/dashboard/service.py
```

Issue:

Goal type handling uses if/elif branches:

```py
if goal.goal_type == GoalType.HOURS:
...
elif goal.goal_type == GoalType.PROBLEMS:
...
else:
...
```

This is fine with three goal types but will become brittle if scoped or custom goals are added.

Recommendation:

- Keep for now.
- If new goal types appear, introduce a strategy map.

## 6.5 Dependency Inversion: Dashboard Directly Uses Goal Models

File:

```text
backend/app/modules/dashboard/service.py
```

Issue:

- Dashboard imports `Goal` and `GoalType`.

Recommendation:

- Dashboard should depend on a summary interface or goals service method, not internal goal models.

---

# 7. Security Concerns

## 7.1 JWT Stored in localStorage

Files:

```text
src/core/storage/tokenStorage.ts
src/features/auth/context/AuthContext.tsx
```

Issue:

- Access token is stored in `localStorage`.

Risk:

- XSS can steal token.

Recommendation:

- For production, move to short-lived access token + refresh token in HTTP-only secure cookie.

## 7.2 No Refresh Tokens or Token Revocation

Files:

```text
backend/app/core/security.py
backend/app/modules/auth/router.py
```

Issue:

- Logout returns 204 but does not invalidate existing JWTs.
- Tokens remain valid until expiry.

Recommendation:

- Add refresh-token architecture before production.
- Consider token rotation.
- Add server-side refresh token store.

## 7.3 Default JWT Secret Exists

File:

```text
backend/app/core/config.py
```

Issue:

Default secret:

```text
change-this-secret-before-production
```

Risk:

- If production deploys without setting `JWT_SECRET_KEY`, tokens are trivially forgeable.

Recommendation:

- In production mode, fail startup if the secret is unchanged.

## 7.4 No Rate Limiting

Affected endpoints:

- `POST /auth/login`
- `POST /auth/register`

Issue:

- Brute-force and abuse protection not implemented.

Recommendation:

- Add rate limiting before public deployment.
- Use Redis-backed limiter for production.

## 7.5 No Password Reset or Email Verification

Issue:

- Basic SaaS account lifecycle is incomplete.

Recommendation:

- Add after core product milestones or before public launch.

## 7.6 CORS Allows All Methods and Headers

File:

```text
backend/app/main.py
```

Current:

```py
allow_methods=["*"]
allow_headers=["*"]
```

Concern:

- Acceptable for development.
- Should be tightened in production if possible.

Recommendation:

- Keep explicit origins.
- Consider explicit methods and headers later.

## 7.7 Missing Security Headers

Issue:

- No middleware for security headers.

Recommendation:

At deployment layer or backend middleware, add:

- Content-Security-Policy
- X-Content-Type-Options
- Referrer-Policy
- frame-ancestors policy

## 7.8 No Global Request Size Limits

Issue:

- Notes/description fields have validation limits, but no global request body size control.

Recommendation:

- Add at reverse proxy/server layer.

---

# 8. Performance Concerns

## 8.1 Large Frontend Bundle

Build output:

```text
dist/assets/index-BnHIbhd5.js   847.07 kB │ gzip: 255.56 kB
```

Vite warning:

```text
Some chunks are larger than 500 kB after minification.
```

Likely causes:

- Recharts is eagerly imported by `DashboardPage`.
- All routes are eagerly imported in `router.tsx`.
- No route-level code splitting.

Recommendation:

- Add lazy loaded routes.
- Lazy load chart-heavy pages.
- Consider replacing Recharts with Apache ECharts before Analytics.

## 8.2 Dashboard Queries Are Multiple Separate Aggregations

Files:

```text
backend/app/modules/dashboard/repository.py
```

Current dashboard makes separate queries for:

- today summary
- activity dates
- recent activities
- mini chart
- active goals
- goal progress totals

Concern:

- Fine for small datasets.
- Could become heavier with many users and activities.

Recommendation:

- Keep for now.
- Add query timing/logging later.
- Optimize after real data measurements.

## 8.3 Streak Calculation Pulls All Activity Dates

File:

```text
backend/app/modules/dashboard/repository.py
```

Current:

- Gets all distinct activity dates for user.
- Calculates longest/current streak in Python.

Concern:

- For users with years of history, this is still probably acceptable.
- At high scale, longest streak can be expensive if dashboard loads often.

Recommendation:

- Keep raw source of truth.
- Consider cached/rebuildable streak summary only after measurement.

## 8.4 Goal Progress Recalculates Totals Per Goal Response

File:

```text
backend/app/modules/goals/service.py
```

Issue:

`_calculate_goal_progress` calls `get_activity_totals` for each goal. Listing N goals can repeat the same aggregate query N times.

Impact:

- This is an avoidable N+1-style aggregate pattern.

Recommendation:

- In `list_goals`, compute activity totals once and pass totals into each response conversion.
- Same for dashboard goal progress.

This is one of the more important backend performance fixes.

## 8.5 Activities Search Uses LIKE Across Multiple Columns

File:

```text
backend/app/modules/activities/repository.py
```

Current search:

- `activity_name LIKE`
- `subject LIKE`
- `topic LIKE`
- `notes LIKE`

Concern:

- Notes search can become slow.
- MySQL regular indexes will not help leading-wildcard `%term%` searches.

Recommendation:

- Fine for V1.
- Consider FULLTEXT index later if search becomes important.

## 8.6 TanStack Query Invalidation Is Broad

Examples:

- Goals mutations invalidate all `goals` queries and `dashboard`.
- Activities mutations invalidate `activities`.

Concern:

- Acceptable now.
- Future Analytics will need invalidation strategy.

Recommendation:

- Centralize query keys before Analytics.

---

# 9. Bundle Optimization Opportunities

## 9.1 Route-Level Lazy Loading

File:

```text
src/app/router.tsx
```

Current:

All pages are eagerly imported.

Recommended:

- Use `React.lazy` or React Router lazy route APIs.
- Split:
  - Dashboard
  - Activities
  - Goals
  - future Analytics
  - future Landing Page

## 9.2 Lazy Load Chart Library

File:

```text
src/features/dashboard/pages/DashboardPage.tsx
```

Current:

```ts
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
```

This pulls charting into the main dashboard route bundle, and because dashboard is the default route, it affects initial app load.

Recommendation:

- Create `DashboardMiniChart` and lazy load it.
- Or lazy load the entire dashboard route.

## 9.3 Evaluate Apache ECharts Before Analytics

Recharts is already causing bundle pressure. Analytics will need more complex chart types:

- line charts
- combined charts
- pie charts
- heatmap
- possibly progress rings

Apache ECharts may be a better long-term charting library.

Recommendation:

- Decide before implementing Analytics.
- Do not use Recharts and ECharts together unless there is a strong reason.

## 9.4 Remove Unused Dependencies

Potential removals:

- `framer-motion`
- `class-variance-authority`
- maybe `clsx`
- maybe `tailwind-merge`

Only remove `clsx` and `tailwind-merge` if `cn()` is removed or remains unused.

## 9.5 Split CSS

`src/index.css` is growing. Splitting CSS by route/feature can improve maintainability, though not necessarily bundle size unless CSS splitting is configured.

---

# 10. Database Improvements

## 10.1 Add Check Constraints Where Supported

Current validation is mostly application-level.

Recommended DB-level constraints:

- `activities.duration_minutes > 0`
- `activities.difficulty BETWEEN 1 AND 5`
- `activities.focus_rating BETWEEN 1 AND 5`
- `coding_details.problems_solved >= 0`
- `goals.target_value > 0`

MySQL 8 supports check constraints.

## 10.2 Decide Goal Delete Strategy

Current:

- Activities soft delete.
- Goals hard delete.

Concern:

- Deleted goals disappear permanently.
- If reports/history later include goals, hard delete may be undesirable.

Recommendation:

- Consider `deleted_at` for goals before production.
- Alternatively, treat `Archived` as non-destructive removal and remove `DELETE`.

## 10.3 Add Goal Scope Fields

Current goals are global.

Potential future columns:

- `activity_type`
- `subject`
- `language`
- `platform`
- `start_date`
- `end_date`

Use carefully. Avoid feature creep, but scoped goals will make the Goals module more meaningful.

## 10.4 User Timezone

Current:

- Dashboard uses backend `date.today()`.

Recommended:

- Add `timezone` to `users` or profile/settings table.
- Use timezone for:
  - today's metrics
  - streaks
  - heatmaps
  - date grouping

## 10.5 Full Text Search

If activity search becomes important:

- Add MySQL FULLTEXT index for `activity_name`, `subject`, `topic`, `notes`.
- Replace leading-wildcard LIKE search with full-text search.

## 10.6 Analytics Indexes

Before Analytics:

Existing useful indexes:

- `activities(user_id, activity_date)`
- `activities(user_id, activity_type, activity_date)`
- `activities(user_id, deleted_at, activity_date)`
- `coding_details(language)`
- `coding_details(platform)`

Potential future indexes:

- `activities(user_id, subject, activity_date)`
- `coding_details(activity_id, language)`
- depending on analytics queries, maybe composite indexes involving platform/language through joins.

Do not add indexes blindly. Add after designing Analytics queries.

## 10.7 Migration Enum Portability

Current migrations use SQLAlchemy `Enum` for MySQL.

Concern:

- Native enum changes can be awkward if adding new values later.

Recommendation:

- Accept for V1.
- If activity/goal types evolve often, consider string columns plus application validation.

---

# 11. API Concerns

## 11.1 Response Error Format Is Inconsistent

Success envelope is consistent.

Issue:

- Errors may be:
  - custom `HTTPException` detail strings
  - FastAPI validation shape
  - unhandled 500s

Recommendation:

- Add global exception handlers.
- Return documented shape consistently.

## 11.2 Missing GET Detail Endpoints

Current:

- Activities have list, create, update, delete.
- Goals have list, create, update, delete.
- No `GET /activities/{id}`.
- No `GET /goals/{id}`.

Not required yet, but may help future detail pages.

## 11.3 PUT Semantics Are Partial

Current:

- `PUT /activities/{id}` accepts partial updates.
- `PUT /goals/{id}` accepts partial updates.

Concern:

- REST convention usually uses PATCH for partial updates.

Recommendation:

- Either switch to PATCH later or document that PUT behaves as partial update.

## 11.4 Logout Endpoint Is Misleading

Current:

- `POST /auth/logout` returns 204.
- No token invalidation happens.

Recommendation:

- Document as client-side logout until refresh tokens exist.
- When refresh tokens are implemented, make logout revoke refresh token.

---

# 12. Frontend Concerns

## 12.1 Mixed Form Handling

Auth:

- React Hook Form + Zod.

Activities/Goals:

- Native `FormData` + Zod.

Concern:

- Inconsistent developer experience.
- Future validation patterns may diverge.

Recommendation:

- Standardize before adding Settings/Analytics filters.

## 12.2 Global CSS Growth

`src/index.css` now contains all feature styles.

Recommendation:

- Split CSS or introduce shared components.

## 12.3 Missing Accessible Button Tooltips

Icon buttons have `aria-label`, which is good.

But there are no visual tooltips. Not critical, but for icon-only controls, tooltips improve usability.

## 12.4 Missing Confirm Before Delete

Delete actions for:

- activities
- coding details
- goals

Currently execute immediately.

Recommendation:

- Add confirmation modal or undo toast.
- Activity deletes are soft delete, but goals/coding details are hard delete.

## 12.5 No Toast System

The docs mention toast/success feedback, but current implementation uses inline states only.

Recommendation:

- Add a lightweight toast system later.

## 12.6 Dashboard Chart Accessibility

Chart exists visually but has limited non-visual alternative.

Recommendation:

- Add summary text/table fallback for chart data.

---

# 13. Backend Concerns

## 13.1 No Automated Tests

This is the biggest backend confidence gap.

Priority tests:

- Register duplicate email.
- Login invalid password.
- Protected endpoint rejects missing/invalid token.
- Activity duration calculation.
- Activity soft delete exclusion.
- Coding details cannot attach to Study activity.
- Coding details ownership.
- Dashboard empty state.
- Goal progress for Hours/Problems/Sessions.
- Goal overdue calculation.

## 13.2 No Transaction Wrapper for Multi-Step Operations

Most operations are simple single commits.

Potential issue:

- Future combined activity + coding details creation should use transaction.

## 13.3 Repository Query Duplication

Dashboard and Goals duplicate aggregate totals.

Recommendation:

- Refactor after Analytics query needs are known.

## 13.4 No Health Endpoint

Deployment milestone will need:

```text
GET /health
```

Include:

- app status
- optionally DB connectivity

## 13.5 No Production Startup Config Validation

Recommended:

- If `APP_ENV=production`, fail if:
  - default JWT secret is used
  - debug is true
  - CORS origins are localhost only

---

# 14. Documentation Concerns

## 14.1 Original Docs Contain Encoding Artifacts

Many original docs contain mojibake such as:

- `â†“`
- `â€¢`
- `âœ“`

Recommendation:

- Clean encoding before public release.

## 14.2 Roadmap Order Differs From Actual Implementation

Original roadmap:

1. Dashboard
2. Analytics
3. Goals

Actual current implementation:

1. Dashboard
2. Goals
3. Analytics not yet implemented

This is acceptable because user explicitly requested Goals before Analytics.

Recommendation:

- Update roadmap or rely on `PROJECT_HANDOFF.md`.

## 14.3 API Docs Are Behind Implementation

Implementation adds detailed goal progress response fields and coding details in activity list responses.

Recommendation:

- Update `docs/04_API_Specification.md` after review if documentation maintenance is requested.

---

# 15. Priority Fix List

## High Priority Before Analytics

1. Add route-level lazy loading to reduce bundle size.
2. Decide charting strategy: keep Recharts with lazy loading or migrate to Apache ECharts.
3. Centralize query keys.
4. Extract shared `unwrapResponse`.
5. Fix goal progress aggregate duplication/N+1 behavior.
6. Add basic backend tests for current modules.

## High Priority Before Deployment

1. Run Alembic migrations against real MySQL.
2. Add health endpoint.
3. Add global error handlers.
4. Enforce production config validation.
5. Add rate limiting for auth.
6. Add refresh-token/session strategy.
7. Add production CORS and security headers.

## Medium Priority

1. Split `src/index.css`.
2. Add confirm/undo for destructive actions.
3. Add toast feedback.
4. Add user timezone support.
5. Add DB check constraints.
6. Decide hard vs soft delete for goals.

## Low Priority

1. Remove empty `.gitkeep` folders if not desired.
2. Remove unused dependencies if not needed soon.
3. Add visual tooltips for icon buttons.

---

# 16. Final Recommendation

The repository is clean enough to continue feature development, but Analytics should not be added blindly on top of the current bundle and aggregation patterns.

Recommended next sequence:

1. Add route-level code splitting.
2. Centralize API helpers/query keys.
3. Fix goal aggregate duplication.
4. Add minimal backend tests around existing business logic.
5. Then implement Analytics.

Do not implement more chart-heavy UI before addressing bundle splitting. The current build already passes but emits a large chunk warning:

```text
dist/assets/index-BnHIbhd5.js   847.07 kB │ gzip: 255.56 kB
```

The most important architectural rule remains:

Do not fake productivity data. Keep raw records as the source of truth and generate dashboard, goal, and future analytics values from real backend data.
