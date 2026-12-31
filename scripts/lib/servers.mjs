// Starts and stops the API and the web app for the run script and the browser tests.
import { spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import path from 'node:path'

import { BACKEND, isWindows, PYTHON, ROOT, SetupError } from './setup.mjs'

const HOST = '127.0.0.1'
const VITE = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
const START_TIMEOUT_MS = 60_000
const KEPT_LOG_LINES = 30

const running = new Set()

function isFree(port, host) {
  return new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => resolve(false))
    server.listen(port, host, () => server.close(() => resolve(true)))
  })
}

/** The wanted port, or the next one that no other program uses. */
export async function findFreePort(wanted) {
  for (let port = wanted; port < wanted + 50; port += 1) {
    // Another program may listen on one address only; both must be free.
    if ((await isFree(port, HOST)) && (await isFree(port, '0.0.0.0'))) return port
  }
  throw new SetupError(`No free port between ${wanted} and ${wanted + 49}.`)
}

function start(name, command, args, { cwd, env, onLine }) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, PYTHONUNBUFFERED: '1', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: !isWindows, // a group of its own, so stopping it also stops its children
  })
  const log = []
  for (const stream of [child.stdout, child.stderr]) {
    let rest = ''
    stream.setEncoding('utf8').on('data', (chunk) => {
      const lines = (rest + chunk).split(/\r?\n/)
      rest = lines.pop()
      for (const line of lines) {
        log.push(line)
        if (log.length > KEPT_LOG_LINES) log.shift()
        onLine?.(line)
      }
    })
  }
  const server = { name, child, log }
  running.add(server)
  child.on('exit', () => running.delete(server))
  return server
}

async function waitUntilReady(server, isReady) {
  const deadline = Date.now() + START_TIMEOUT_MS
  while (Date.now() < deadline) {
    if (server.child.exitCode !== null) break
    if (await isReady().catch(() => false)) return
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new SetupError(`${server.name} did not start:\n\n${server.log.join('\n')}`)
}

/** True when Prodify, and not some other program, answers at this address. */
export async function isProdifyApi(origin) {
  const response = await fetch(`${origin}/health`, { signal: AbortSignal.timeout(2_000) })
  return (await response.json()).service === 'prodify'
}

export async function startApi({ port, webOrigins, reload = false, env = {}, onLine }) {
  const args = ['-m', 'uvicorn', 'app.main:app', '--host', HOST, '--port', String(port)]
  if (reload) args.push('--reload', '--reload-dir', 'app')
  const server = start('The API', PYTHON, args, {
    cwd: BACKEND,
    env: { CORS_ORIGINS: webOrigins.join(','), ...env },
    onLine,
  })
  await waitUntilReady(server, () => isProdifyApi(`http://${HOST}:${port}`))
  return server
}

export async function startWeb({ port, args = [], env = {}, onLine }) {
  const server = start(
    'The web app',
    process.execPath,
    [VITE, ...args, '--host', HOST, '--port', String(port), '--strictPort'],
    { cwd: ROOT, env, onLine },
  )
  await waitUntilReady(server, async () => (await fetch(`http://${HOST}:${port}/`)).ok)
  return server
}

export function buildWeb({ outDir, apiBaseUrl, stdio = 'inherit' }) {
  const result = spawnSync(
    process.execPath,
    [VITE, 'build', '--logLevel', 'warn', '--outDir', outDir, '--emptyOutDir'],
    { cwd: ROOT, stdio, env: { ...process.env, VITE_API_BASE_URL: apiBaseUrl } },
  )
  if (result.status !== 0) throw new SetupError('The web app did not build.')
}

/** Stops what this script started, including the reloader's child processes. */
export function stopAll() {
  for (const { child } of running) {
    if (child.exitCode !== null) continue
    if (isWindows) {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    } else {
      try {
        process.kill(-child.pid, 'SIGTERM')
      } catch {
        // already gone
      }
    }
  }
  running.clear()
}
