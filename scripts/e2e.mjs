// Browser tests: drive the real UI against the real API at three screen sizes.
//
//   npm run test:e2e                      starts a throwaway API, database and build itself
//   npm run test:e2e -- --shots <folder>  keeps a full-page screenshot of every page
//   npm run test:e2e -- --api <url>/api/v1 --web <url>   tests a copy that already runs
//
// Needs Microsoft Edge or Google Chrome; Playwright downloads no browser of its own.
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'

import { buildWeb, findFreePort, startApi, startWeb, stopAll } from './lib/servers.mjs'
import { BACKEND, PYTHON, run } from './lib/setup.mjs'

const { values: options } = parseArgs({
  options: { api: { type: 'string' }, web: { type: 'string' }, shots: { type: 'string' } },
})
if (options.shots) mkdirSync(options.shots, { recursive: true })

const VIEWPORTS = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1440, height: 900 },
}
const PAGES = ['Dashboard', 'Activities', 'Improve', 'Analytics', 'Goals']
const STEP_TIMEOUT_MS = 15_000

/** Starts everything on free ports with an empty database in a temporary folder. */
async function startApp() {
  if (options.api && options.web) return { API: options.api, WEB: options.web, stop: () => {} }

  const folder = mkdtempSync(path.join(tmpdir(), 'prodify-e2e-'))
  const apiPort = await findFreePort(8100)
  const webPort = await findFreePort(4173)
  const WEB = `http://127.0.0.1:${webPort}`
  const API = `http://127.0.0.1:${apiPort}/api/v1`
  const env = {
    APP_ENV: 'development',
    DATABASE_URL: `sqlite:///${path.join(folder, 'e2e.db').replaceAll('\\', '/')}`,
    JWT_SECRET_KEY: 'only-used-by-the-throwaway-browser-test-server',
    AUTH_RATE_LIMIT_ATTEMPTS: '1000',
  }
  run(PYTHON, ['-m', 'alembic', 'upgrade', 'head'], {
    cwd: BACKEND,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  const outDir = path.join(folder, 'web')
  buildWeb({ outDir, apiBaseUrl: API })
  await Promise.all([
    startApi({ port: apiPort, webOrigins: [WEB], env }),
    startWeb({ port: webPort, args: ['preview', '--outDir', outDir] }),
  ])
  return {
    API,
    WEB,
    stop: () => {
      stopAll()
      rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
    },
  }
}

const failures = []

/** Collects the lines of one screen size, so parallel runs do not mix in the output. */
function createReport(label) {
  const lines = [`\n${label}`]
  return {
    check(condition, message) {
      lines.push(`  ${condition ? 'ok  ' : 'FAIL'} ${message}`)
      if (!condition) failures.push(`${label}: ${message}`)
    },
    print: () => console.log(lines.join('\n')),
  }
}

function isoDaysAgo(days) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const TAKEAWAY = 'RANK leaves gaps, DENSE_RANK does not'
const SEED = [
  ['Study', 'SQL window functions', 'SQL', 1, '08:00', '09:00', null],
  ['Coding', 'LeetCode arrays', 'Python', 1, '19:00', '19:45', 'Two pointers beat nested loops'],
  ['Study', 'SQL joins deep dive', 'SQL', 3, '07:30', '08:30', TAKEAWAY],
  ['Coding', 'Prodify backend', 'Python', 4, '20:00', '21:30', null],
  ['Study', 'System design basics', 'Architecture', 7, '09:00', '10:00', 'Caches go stale'],
  ['Study', 'SQL CTEs', 'sql', 8, '08:00', '09:00', 'Recursive CTEs need an end condition'],
  ['Coding', 'Graph problems', 'Python', 9, '18:00', '19:00', 'BFS finds the shortest path'],
  ['Study', 'Docker networking', 'DevOps', 31, '10:00', '11:00', 'Bridge networks isolate'],
]

/** One account per screen size, so the runs cannot influence each other. */
async function seed({ API }, label, check) {
  const call = async (pathname, { method = 'GET', token, body } = {}) => {
    const response = await fetch(`${API}${pathname}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const payload = await response.json().catch(() => null)
    if (!response.ok) throw new Error(`${method} ${pathname}: ${JSON.stringify(payload)}`)
    return { data: payload?.data, headers: response.headers }
  }

  const user = {
    name: 'E2E Tester',
    email: `e2e-${label}-${Date.now()}@example.com`,
    password: 'e2e-only-pass-1',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }
  await call('/auth/register', { method: 'POST', body: user })
  const login = await call('/auth/login', { method: 'POST', body: user })
  const token = login.data.access_token
  const post = (pathname, body) => call(pathname, { method: 'POST', token, body })

  for (const [type, name, subject, day, start, end, takeaway] of SEED) {
    const { data } = await post('/activities', {
      activity_type: type,
      activity_name: name,
      subject,
      activity_date: isoDaysAgo(day),
      start_time: start,
      end_time: end,
      takeaway,
      focus_rating: 4,
    })
    if (type === 'Coding') {
      const details = { language: 'Python', platform: 'LeetCode', problems_solved: 3 }
      await post(`/activities/${data.id}/coding`, details)
    }
  }
  await post('/goals', {
    title: '20 hours of SQL',
    goal_type: 'Hours',
    target_value: 20,
    subject: 'SQL',
    deadline: isoDaysAgo(-60),
  })
  const { data: goals, headers } = await call('/goals', { token })
  check(goals.items[0].progress_value === 3, 'a goal counts only its own subject')
  check(headers.get('x-frame-options') === 'DENY', 'responses carry security headers')
  return user
}

async function testViewport(browser, app, label) {
  const report = createReport(label)
  const { check } = report
  const context = await browser.newContext({
    viewport: VIEWPORTS[label],
    reducedMotion: 'reduce',
    hasTouch: label === 'phone',
  })
  context.setDefaultTimeout(STEP_TIMEOUT_MS)
  const page = await context.newPage()
  const pageErrors = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && pageErrors.push(message.text()))

  // The desktop header and the phone tab bar both hold these links; roles skip the hidden one.
  const openPage = async (name, pattern) => {
    await page.getByRole('navigation').getByRole('link', { name }).click()
    await page.waitForURL(pattern)
    await page.getByRole('heading', { level: 1 }).waitFor()
  }
  const visible = (text) => page.getByText(text).first().waitFor()
  let shot = 0
  const finishPage = async (name) => {
    await page.waitForLoadState('networkidle')
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    check(scrollWidth <= innerWidth, `${name}: nothing sticks out sideways`)
    if (options.shots) {
      shot += 1
      const file = `${String(shot).padStart(2, '0')}-${name}-${label}.png`
      await page.waitForTimeout(400) // charts draw after their data arrived
      await page.screenshot({ path: path.join(options.shots, file), fullPage: true })
    }
  }

  try {
    const user = await seed(app, label, check)

    // Landing and sign-in
    await page.goto(`${app.WEB}/`, { waitUntil: 'networkidle' })
    await visible('PRODIFY')
    await finishPage('landing')
    await page.goto(`${app.WEB}/analytics?range=90d`)
    await page.waitForURL('**/login')
    await page.getByLabel('Email').fill(user.email)
    await page.getByRole('textbox', { name: 'Password' }).fill('wrong-password-1')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await page.getByRole('alert').waitFor()
    pageErrors.length = 0 // the browser reports the expected 401 as an error
    await page.getByRole('textbox', { name: 'Password' }).fill(user.password)
    await finishPage('login')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await page.waitForURL('**/analytics?range=90d')
    check(true, 'signing in returns to the page that asked for it')

    // Dashboard
    await openPage(PAGES[0], '**/dashboard')
    await visible(/of 5 days/)
    await visible('Recent sessions')
    await page.getByRole('heading', { name: /recall checks? due/ }).waitFor()
    await page.locator('canvas').waitFor()
    await finishPage('dashboard')

    // Quick log, while the first load of the list is still on its way with older data
    const holdResponse = async (route) => {
      const response = await route.fetch()
      await new Promise((resolve) => setTimeout(resolve, 2_500))
      await route.fulfill({ response }).catch(() => {}) // the page may have dropped it
    }
    await page.route(/\/activities(\?|$)/, holdResponse, { times: 1 })
    await openPage(PAGES[1], '**/activities')
    const quick = page.getByRole('form', { name: 'Quick log' })
    await quick.getByLabel('What did you do?').fill('Quick entry')
    await quick.getByRole('radio', { name: '15 min' }).click()
    await quick.getByLabel(/One thing you learned/).fill('Quick log works')
    await quick.getByRole('button', { name: 'Log 15 minutes' }).click()
    await visible('Logged. Nice work.')
    await page.getByRole('heading', { name: 'Quick entry' }).waitFor()
    check(true, 'quick log adds a session')

    // Delete and undo
    await page.getByRole('button', { name: 'Delete Quick entry' }).click()
    await visible('Deleted "Quick entry".')
    await page.getByRole('heading', { name: 'Quick entry' }).waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'Undo' }).click()
    await page.getByRole('heading', { name: 'Quick entry' }).waitFor()
    check(true, 'a deleted session comes back with Undo')

    // The timer keeps running on other pages and survives a reload
    const timer = page.getByRole('region', { name: 'Focus timer' })
    await timer.getByLabel('What are you working on?').fill('Timed work')
    await timer.getByRole('button', { name: 'Start session' }).click()
    await visible('Recording')
    await openPage(PAGES[4], '**/goals')
    await page.reload()
    await page.getByRole('link', { name: 'Running timer' }).click()
    await page.waitForURL('**/activities')
    await timer.getByRole('button', { name: 'Stop and log' }).click()
    await page.reload()
    await page.getByRole('heading', { name: 'Save session' }).waitFor()
    check(true, 'a stopped session survives a reload')
    check(
      (await page.getByLabel('Activity name').inputValue()) === 'Timed work',
      'the timer fills in the form',
    )
    // One minute long, so just after midnight it would start on the day before.
    await page.getByLabel('Start time').fill('00:00')
    await page.getByLabel('End time').fill('00:01')
    await page.getByRole('button', { name: 'Save activity' }).click()
    await visible('Session saved.')
    await page.getByRole('heading', { name: 'Timed work' }).waitFor()
    await finishPage('activities')

    // Filters live in the address
    await page.getByRole('searchbox', { name: 'Search' }).fill('docker')
    await page.waitForURL(/search=docker/)
    await visible(/^1 session match/)
    await page.reload()
    await page.getByRole('heading', { name: 'Docker networking' }).waitFor()
    check(true, 'filters survive a reload')

    // Recall check
    await openPage(PAGES[2], '**/review')
    await visible('What to do next')
    const prompts = page.getByRole('region', { name: 'Recall checks' })
    const before = await prompts.getByRole('article').count()
    await prompts
      .getByRole('button', { name: /reveal/ })
      .first()
      .click()
    await prompts.getByRole('button', { name: 'Remembered' }).click()
    await visible('Nice. The next check waits longer.')
    await prompts
      .getByRole('article')
      .nth(before - 1)
      .waitFor({ state: 'detached' })
    check(true, 'an answered recall check leaves the list')
    await finishPage('review')

    // Analytics
    await openPage(PAGES[3], '**/analytics')
    await page.locator('canvas').first().waitFor()
    await page.getByRole('radio', { name: '12 months' }).click()
    await page.waitForURL(/range=12m/)
    await page.getByRole('heading', { name: 'Time logged' }).waitFor()
    await page.getByText('Show as table').click()
    await page.getByRole('columnheader', { name: 'Problems' }).waitFor()
    await page.getByText('Show as table').click()
    check((await page.locator('.heatmap [data-date]').count()) >= 365, 'heatmap covers a year')
    await finishPage('analytics')
    await page.getByRole('link', { name: 'SQL', exact: true }).click()
    await page.waitForURL(/activities\?subject=SQL/)
    await visible(/sessions match/)
    check(true, 'a subject leads to its sessions')

    // Goals
    await openPage(PAGES[4], '**/goals')
    await page.getByRole('heading', { name: '20 hours of SQL' }).waitFor()
    await page.getByRole('button', { name: 'New goal' }).click()
    await page.getByLabel('Title').fill('Ten sessions')
    await page.getByLabel('Target').fill('10')
    await page.getByLabel('Measured in').selectOption('Sessions')
    await page.getByRole('button', { name: 'Create goal' }).click()
    await visible('Goal created.')
    await page.getByRole('heading', { name: 'Ten sessions' }).waitFor()
    await finishPage('goals')
    await page.getByRole('button', { name: 'Delete Ten sessions' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete goal' }).click()
    await page.getByRole('heading', { name: 'Ten sessions' }).waitFor({ state: 'detached' })
    check(true, 'goals can be created and deleted')

    // Settings
    await page.getByRole('link', { name: 'Settings' }).click()
    await page.waitForURL('**/settings')
    await page.getByRole('radio', { name: '4' }).click()
    await page.getByRole('button', { name: 'Save preferences' }).click()
    await visible('Preferences saved.')
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ])
    const csv = readFileSync(await download.path(), 'utf8')
    check(csv.includes('Docker networking'), 'the CSV export holds the sessions')
    await finishPage('settings')
    await openPage(PAGES[0], '**/dashboard')
    await visible(/of 4 days/)
    check(true, 'the new weekly target reaches the dashboard')

    // Leaving
    await page.goto(`${app.WEB}/nowhere`)
    await page.getByRole('heading', { name: 'Page not found' }).waitFor()
    await page.goto(`${app.WEB}/dashboard`)
    await page.getByRole('button', { name: 'Log out' }).click()
    await page.waitForURL(/\/(login)?$/)
    await page.goto(`${app.WEB}/dashboard`)
    await page.waitForURL('**/login')
    check(true, 'after logging out the pages are closed')

    check(pageErrors.length === 0, `no errors in the console ${pageErrors.slice(0, 3).join(' | ')}`)
  } catch (error) {
    check(false, `stopped at ${page.url()}: ${error.message}`)
    if (options.shots) {
      await page.screenshot({ path: path.join(options.shots, `failed-${label}.png`) })
    }
  } finally {
    await context.close()
    report.print()
  }
}

let app
try {
  app = await startApp()
  const browser = await chromium
    .launch({ channel: 'msedge' })
    .catch(() => chromium.launch({ channel: 'chrome' }))
  await Promise.all(Object.keys(VIEWPORTS).map((label) => testViewport(browser, app, label)))
  await browser.close()
} catch (error) {
  failures.push(error.message)
} finally {
  app?.stop()
  stopAll()
}

if (failures.length) {
  console.error(`\n${failures.length} failed:\n- ${failures.join('\n- ')}`)
  process.exit(1)
}
console.log('\nAll browser tests passed.')
