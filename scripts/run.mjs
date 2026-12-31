// Runs all of Prodify with one command: npm start, or run.bat on Windows
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs, styleText } from 'node:util'

import {
  buildWeb,
  findFreePort,
  isProdifyApi,
  startApi,
  startWeb,
  stopAll,
} from './lib/servers.mjs'
import { BACKEND, isWindows, PYTHON, setup, SetupError, STATE } from './lib/setup.mjs'

const HELP = `Prodify

  npm start                 install what is missing, then run the app
  npm start -- --demo       also create a demo account with a few months of data
  npm start -- --preview    run the optimised production build instead of the dev server
  npm start -- --setup-only prepare everything, but do not start
  npm start -- --no-open    do not open the browser
  npm run check             run every test and check

run.bat takes the same options.`

const RUNNING_FILE = path.join(STATE, 'running.json')

function readOptions() {
  try {
    return parseArgs({
      options: {
        demo: { type: 'boolean' },
        preview: { type: 'boolean' },
        'setup-only': { type: 'boolean' },
        'no-open': { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    }).values
  } catch (error) {
    throw new SetupError(`${error.message}\n\n${HELP}`)
  }
}

function openBrowser(url) {
  const [command, args] = isWindows
    ? ['cmd', ['/c', 'start', '', url]]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]]
  spawn(command, args, { stdio: 'ignore', detached: true })
    .on('error', () => {}) // no browser on this machine; the address is printed anyway
    .unref()
}

/** The address of a copy that is already running, so a second start does not add another. */
async function findRunningCopy() {
  if (!existsSync(RUNNING_FILE)) return null
  try {
    const { web, api } = JSON.parse(readFileSync(RUNNING_FILE, 'utf8'))
    const isUp = (await isProdifyApi(api)) && (await fetch(web)).ok
    return isUp ? web : null
  } catch {
    return null // left behind by a copy that was closed
  }
}

function seedDemo() {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
  const result = spawnSync(PYTHON, ['-m', 'app.cli', 'seed-demo', '--timezone', timeZone], {
    cwd: BACKEND,
    stdio: 'inherit',
  })
  if (result.status !== 0) throw new SetupError('The demo account could not be created.')
}

function printLine(name, color) {
  return (line) => line.trim() && console.log(`${styleText(color, name)} ${line}`)
}

async function main() {
  const options = readOptions()
  if (options.help) return console.log(HELP)

  const runningAt = options['setup-only'] ? null : await findRunningCopy()
  if (runningAt) {
    if (options.demo) seedDemo()
    console.log(`Prodify is already running at ${runningAt}`)
    if (!options['no-open']) openBrowser(runningAt)
    return
  }

  setup()
  if (options.demo) seedDemo()
  if (options['setup-only']) return console.log('Ready. Start it with: npm start')

  const apiPort = await findFreePort(8000)
  const webPort = await findFreePort(5173)
  const api = `http://127.0.0.1:${apiPort}`
  const web = `http://127.0.0.1:${webPort}`
  const apiBaseUrl = `${api}/api/v1`

  const stop = (code) => {
    stopAll()
    rmSync(RUNNING_FILE, { force: true })
    process.exit(code)
  }
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => stop(0))

  try {
    console.log('Starting Prodify')
    const outDir = path.join(STATE, 'web')
    if (options.preview) buildWeb({ outDir, apiBaseUrl })
    const servers = await Promise.all([
      startApi({
        port: apiPort,
        webOrigins: [web, `http://localhost:${webPort}`],
        reload: !options.preview,
        onLine: printLine('api', 'cyan'),
      }),
      startWeb({
        port: webPort,
        args: options.preview ? ['preview', '--outDir', outDir] : [],
        env: { VITE_API_BASE_URL: apiBaseUrl },
        onLine: printLine('web', 'yellow'),
      }),
    ])
    for (const { name, child } of servers) {
      child.on('exit', () => {
        // Ctrl+C reaches the servers as well; give that signal the chance to end us normally.
        setTimeout(() => {
          console.error(`${name} stopped, so the other part is stopped too.`)
          stop(1)
        }, 500)
      })
    }
  } catch (error) {
    stopAll()
    throw error
  }

  writeFileSync(RUNNING_FILE, JSON.stringify({ web, api }))
  console.log(
    [
      '',
      `  ${styleText('bold', 'Prodify is running')}`,
      `  App       ${web}`,
      `  API docs  ${api}/docs`,
      ...(options.demo ? ['  Demo      demo@example.com / demo-pass-123'] : []),
      '  Stop      Ctrl+C',
      '',
    ].join('\n'),
  )
  if (!options['no-open']) openBrowser(web)
}

main().catch((error) => {
  console.error(error instanceof SetupError ? `\n${error.message}` : error)
  process.exit(1)
})
