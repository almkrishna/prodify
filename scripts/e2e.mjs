// End-to-end smoke test: drives the real UI against the real API in a headless browser.
//
// Prerequisites (see docs/TESTING.md):
//   backend:  uvicorn app.main:app --port 8000   (any DATABASE_URL)
//   frontend: npm run build && npx vite preview --port 4173
//   browser:  Microsoft Edge or Chrome installed (no Playwright browser download needed)
//
// Usage: node scripts/e2e.mjs [--shots <dir>] [--api http://127.0.0.1:8000/api/v1] [--web http://127.0.0.1:4173]

import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((arg, index, all) => (arg.startsWith('--') ? [arg.slice(2), all[index + 1]] : null))
    .filter(Boolean),
)
const API = args.api ?? 'http://127.0.0.1:8000/api/v1'
const WEB = args.web ?? 'http://127.0.0.1:4173'
const SHOTS = args.shots ?? path.join(process.cwd(), 'e2e-screenshots')
mkdirSync(SHOTS, { recursive: true })

const VIEWPORTS = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1440, height: 900 },
}

const stamp = Date.now()
const user = {
  name: 'E2E Tester',
  email: `e2e-${stamp}@example.com`,
  password: `E2e-pass-${stamp}!`,
  // Register in this machine's zone so "today" in the app matches the seeded dates below.
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
}

const failures = []
function check(condition, message) {
  if (!condition) {
    failures.push(message)
    console.error(`  FAIL ${message}`)
  } else {
    console.log(`  ok   ${message}`)
  }
}

function isoDaysAgo(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function api(pathname, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${API}${pathname}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {
    // non-JSON (CSV etc.)
  }
  return { status: response.status, json, text, headers: response.headers }
}

async function seed() {
  console.log('Seeding data through the API')
  const register = await api('/auth/register', { method: 'POST', body: user })
  check(register.status === 201, `register -> ${register.status}`)
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: user.email, password: user.password },
  })
  check(login.status === 200, `login -> ${login.status}`)
  const token = login.json.data.access_token

  const sessions = [
    {
      type: 'Study',
      name: 'SQL window functions',
      subject: 'SQL',
      day: 0,
      start: '08:00',
      end: '09:00',
      takeaway: 'RANK leaves gaps, DENSE_RANK does not',
    },
    {
      type: 'Coding',
      name: 'LeetCode arrays',
      subject: 'Python',
      day: 0,
      start: '19:00',
      end: '19:45',
      takeaway: 'Two pointers beat nested loops for sorted input',
    },
    {
      type: 'Study',
      name: 'SQL indexing',
      subject: 'SQL',
      day: 1,
      start: '08:00',
      end: '08:40',
      takeaway: 'Composite index column order matters',
    },
    {
      type: 'Study',
      name: 'SQL joins deep dive',
      subject: 'SQL',
      day: 3,
      start: '07:30',
      end: '08:30',
      takeaway: 'Filter in ON vs WHERE differs for outer joins',
    },
    {
      type: 'Coding',
      name: 'Prodify backend',
      subject: 'Python',
      day: 4,
      start: '20:00',
      end: '21:30',
      takeaway: null,
    },
    {
      type: 'Study',
      name: 'System design basics',
      subject: 'Architecture',
      day: 7,
      start: '09:00',
      end: '10:00',
      takeaway: 'Cache invalidation is the hard part',
    },
    {
      type: 'Study',
      name: 'SQL CTEs',
      subject: 'SQL',
      day: 8,
      start: '08:00',
      end: '09:00',
      takeaway: 'Recursive CTEs need a termination condition',
    },
    {
      type: 'Coding',
      name: 'Graph problems',
      subject: 'Python',
      day: 9,
      start: '18:00',
      end: '19:00',
      takeaway: 'BFS for shortest path in unweighted graphs',
    },
    {
      type: 'Study',
      name: 'Docker networking',
      subject: 'DevOps',
      day: 31,
      start: '10:00',
      end: '11:00',
      takeaway: 'Bridge networks isolate containers by default',
    },
  ]
  for (const s of sessions) {
    const created = await api('/activities', {
      method: 'POST',
      token,
      body: {
        activity_type: s.type,
        activity_name: s.name,
        subject: s.subject,
        activity_date: isoDaysAgo(s.day),
        start_time: s.start,
        end_time: s.end,
        takeaway: s.takeaway,
        focus_rating: 4,
      },
    })
    check(created.status === 201, `seed activity "${s.name}" -> ${created.status}`)
    if (s.type === 'Coding' && created.status === 201) {
      const details = await api(`/activities/${created.json.data.id}/coding`, {
        method: 'POST',
        token,
        body: { language: 'Python', platform: 'LeetCode', problems_solved: 3 },
      })
      check(details.status === 201, `seed coding details -> ${details.status}`)
    }
  }

  const goal = await api('/goals', {
    method: 'POST',
    token,
    body: { title: '20 hours of SQL', goal_type: 'Hours', target_value: 20 },
  })
  check(goal.status === 201, `seed goal -> ${goal.status}`)

  const dashboard = await api('/dashboard', { token })
  check(dashboard.status === 200, 'dashboard API responds')
  check(dashboard.json.data.consistency.target_days === 5, 'consistency target defaults to 5')
  check(
    dashboard.json.data.due_reviews >= 2,
    `due reviews seeded (${dashboard.json.data.due_reviews})`,
  )

  const review = await api('/review/weekly', { token })
  check(
    review.status === 200 && review.json.data.suggestions.length > 0,
    'weekly review has suggestions',
  )

  const csv = await api('/settings/export.csv', { token })
  check(csv.status === 200 && csv.text.startsWith('id,activity_date'), 'CSV export works')

  const headers = await api('/health')
  check(headers.headers.get('x-frame-options') === 'DENY', 'security headers present')

  return token
}

async function snap(page, name) {
  const size = page.viewportSize()
  const label = Object.entries(VIEWPORTS).find(([, v]) => v.width === size.width)?.[0] ?? size.width
  await page.screenshot({ path: path.join(SHOTS, `${name}-${label}.png`), fullPage: true })
}

async function runBrowser() {
  const browser = await chromium
    .launch({ channel: 'msedge', headless: true })
    .catch(() => chromium.launch({ channel: 'chrome', headless: true }))
  console.log('Browser launched')

  for (const [label, viewport] of Object.entries(VIEWPORTS)) {
    console.log(`\nViewport: ${label} (${viewport.width}x${viewport.height})`)
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const pageErrors = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('favicon')) {
        pageErrors.push(message.text())
      }
    })

    // Landing
    await page.goto(`${WEB}/`, { waitUntil: 'networkidle' })
    check(await page.getByText('PRODIFY').first().isVisible(), 'landing hero renders')
    check(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      'landing has no horizontal overflow',
    )
    await snap(page, '01-landing')

    // Login via UI
    await page.getByRole('link', { name: 'Login' }).first().click()
    await page.waitForURL('**/login')
    await page.getByLabel('Email').fill(user.email)
    await page.getByLabel('Password').fill(user.password)
    await snap(page, '02-login')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await page.waitForURL('**/dashboard')
    await page.getByText('This week').first().waitFor()
    await page.waitForLoadState('networkidle')
    check(
      await page
        .getByText(/of 5 days/)
        .first()
        .isVisible(),
      'dashboard consistency ring visible',
    )
    check(await page.getByText('Recent sessions').isVisible(), 'dashboard recent sessions visible')
    check(
      await page
        .getByText(/recall check/i)
        .first()
        .isVisible(),
      'dashboard shows due recall checks',
    )
    check(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      'dashboard has no horizontal overflow',
    )
    await snap(page, '03-dashboard')

    // Activities: quick log
    await page.getByRole('link', { name: 'Activities' }).first().click()
    await page.waitForURL('**/activities')
    await page.getByText('Focus timer').waitFor()
    await page.waitForLoadState('networkidle')
    const quick = page.getByRole('form', { name: 'Quick log' })
    await quick.getByLabel('What did you do?').fill(`Quick log ${label}`)
    await quick.getByRole('radio', { name: '15 min' }).click()
    await quick.getByLabel(/One thing you learned/).fill('Quick log works')
    await quick.getByRole('button', { name: /Log 15 minutes/ }).click()
    await page.getByText('Logged. Nice work.').waitFor()
    await page.getByText(`Quick log ${label}`).first().waitFor()
    check(true, 'quick log creates a session')

    // Activities: timer start -> stop -> save
    await page.getByRole('button', { name: 'Start session' }).click()
    await page.getByText('Recording').waitFor()
    await page.waitForTimeout(1200)
    await page.getByRole('button', { name: 'Stop and log' }).click()
    await page.getByRole('heading', { name: 'Save session' }).waitFor()
    await page.getByLabel('Activity name').fill(`Timer session ${label}`)
    await page.getByRole('button', { name: 'Save activity' }).click()
    await page.getByText('Session saved.').waitFor()
    check(true, 'timer flow saves a session')
    await snap(page, '04-activities')

    // Improve page: answer a recall prompt
    await page.getByRole('link', { name: 'Improve' }).first().click()
    await page.waitForURL('**/review')
    await page.getByText('What to do next').waitFor()
    await page.waitForLoadState('networkidle')
    check(
      await page
        .getByText(/vs last week|same as last week|new/)
        .first()
        .isVisible(),
      'review comparison renders',
    )
    const reveal = page.getByRole('button', { name: /reveal/i }).first()
    if (await reveal.isVisible()) {
      await reveal.click()
      await page.getByRole('button', { name: 'Remembered' }).first().click()
      await page.waitForLoadState('networkidle')
      check(true, 'recall prompt recorded')
    } else {
      check(false, 'recall prompt available on review page')
    }
    await snap(page, '05-review')

    // Analytics
    await page.getByRole('link', { name: 'Analytics' }).first().click()
    await page.waitForURL('**/analytics')
    await page.getByText('Study hours').first().waitFor()
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(600)
    const canvases = await page.locator('canvas').count()
    check(canvases >= 4, `analytics renders charts (${canvases} canvases)`)
    await snap(page, '06-analytics')

    // Goals
    await page.getByRole('link', { name: 'Goals' }).first().click()
    await page.waitForURL('**/goals')
    await page.getByText('20 hours of SQL').waitFor()
    check(true, 'goals list renders seeded goal')
    await snap(page, '07-goals')

    // Settings: change target, export CSV
    await page.getByRole('link', { name: 'Settings' }).first().click()
    await page.waitForURL('**/settings')
    await page.getByRole('radio', { name: '4' }).click()
    await page.getByRole('button', { name: 'Save preferences' }).click()
    await page.getByText('Preferences saved.').waitFor()
    check(true, 'weekly target saved')
    const downloadPromise = page.waitForEvent('download', { timeout: 10_000 })
    await page.getByRole('button', { name: 'Export CSV' }).click()
    const download = await downloadPromise
    check(
      download.suggestedFilename().endsWith('.csv'),
      `CSV download (${download.suggestedFilename()})`,
    )
    await snap(page, '08-settings')

    // Dashboard reflects new target
    await page.getByRole('link', { name: 'Dashboard' }).first().click()
    await page.waitForURL('**/dashboard')
    await page
      .getByText(/of 4 days/)
      .first()
      .waitFor()
    check(true, 'dashboard reflects updated target')

    // Reset target for next viewport
    await page.goto(`${WEB}/settings`, { waitUntil: 'networkidle' })
    await page.getByRole('radio', { name: '5' }).click()
    await page.getByRole('button', { name: 'Save preferences' }).click()
    await page.getByText('Preferences saved.').waitFor()

    // Logout
    await page.getByRole('button', { name: 'Log out' }).click()
    await page.waitForURL(/\/(login)?$/)
    check(true, 'logout returns to public page')

    const realErrors = pageErrors.filter((e) => !/ResizeObserver loop/.test(e))
    check(realErrors.length === 0, `no console/page errors (${realErrors.length})`)
    if (realErrors.length) console.error(realErrors.slice(0, 5))

    await context.close()
  }

  await browser.close()
}

try {
  await seed()
  await runBrowser()
} catch (error) {
  failures.push(`Unhandled: ${error?.message ?? error}`)
  console.error(error)
}

console.log(`\nScreenshots: ${SHOTS}`)
if (failures.length) {
  console.error(`\n${failures.length} failure(s):\n- ${failures.join('\n- ')}`)
  process.exit(1)
}
console.log('\nAll end-to-end checks passed.')
