// Everything a fresh checkout needs before it can start. Each step is skipped when done.
import { spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const isWindows = process.platform === 'win32'
export const ROOT = realpathSync.native(fileURLToPath(new URL('../..', import.meta.url)))
export const BACKEND = path.join(ROOT, 'backend')
/** Local state of the scripts; ignored by git. */
export const STATE = path.join(ROOT, '.run')
export const PYTHON = path.join(
  BACKEND,
  '.venv',
  isWindows ? path.join('Scripts', 'python.exe') : path.join('bin', 'python'),
)

const MIN_PYTHON = [3, 11]
const PLACEHOLDER_SECRET = 'change-this-secret-before-production'

/** A problem the person at the keyboard can fix; shown without a stack trace. */
export class SetupError extends Error {}

export function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: ROOT, stdio: 'inherit', ...options })
  if (result.error || result.status !== 0) {
    throw new SetupError(`"${command} ${args.join(' ')}" failed. The reason is printed above.`)
  }
  return result
}

function findPython() {
  const candidates = isWindows ? [['py', '-3'], ['python'], ['python3']] : [['python3'], ['python']]
  for (const [command, ...prefix] of candidates) {
    const probe = 'import sys; print(sys.version_info[0], sys.version_info[1])'
    const { status, stdout } = spawnSync(command, [...prefix, '-c', probe], { encoding: 'utf8' })
    if (status !== 0) continue
    const [major, minor] = stdout.trim().split(' ').map(Number)
    if (major === MIN_PYTHON[0] && minor >= MIN_PYTHON[1]) return [command, prefix]
  }
  throw new SetupError(
    `Python ${MIN_PYTHON.join('.')} or newer is needed. Install it from https://www.python.org/downloads/ and run this again.`,
  )
}

/** Runs `install` only when the files differ from the ones installed last time. */
function whenChanged(name, files, isInstalled, install) {
  const stamp = path.join(STATE, `${name}.sha256`)
  const hash = createHash('sha256')
  for (const file of files) hash.update(readFileSync(file))
  const current = hash.digest('hex')
  if (isInstalled && existsSync(stamp) && readFileSync(stamp, 'utf8') === current) return
  install()
  writeFileSync(stamp, current)
}

function installFrontend() {
  const lockfile = path.join(ROOT, 'package-lock.json')
  const isInstalled = existsSync(path.join(ROOT, 'node_modules', 'vite'))
  whenChanged('frontend', [lockfile], isInstalled, () => {
    console.log('Installing frontend packages')
    // npm is a .cmd file on Windows, which only starts through a shell.
    run('npm', [isInstalled ? 'install' : 'ci', '--no-audit', '--no-fund'], { shell: isWindows })
  })
}

function installBackend() {
  if (!existsSync(PYTHON)) {
    console.log('Creating the Python environment')
    const [command, prefix] = findPython()
    run(command, [...prefix, '-m', 'venv', path.join(BACKEND, '.venv')])
  }
  const files = ['requirements.txt', 'requirements-dev.txt'].map((f) => path.join(BACKEND, f))
  whenChanged('backend', files, true, () => {
    console.log('Installing backend packages')
    const pip = ['-m', 'pip', 'install', '--disable-pip-version-check', '--quiet']
    run(PYTHON, [...pip, '-r', files[1]])
  })
}

/** Creates backend/.env, and never leaves the published placeholder as the signing secret. */
function prepareEnvFile() {
  const target = path.join(BACKEND, '.env')
  const isNew = !existsSync(target)
  const content = readFileSync(isNew ? path.join(BACKEND, '.env.example') : target, 'utf8')
  if (!content.includes(PLACEHOLDER_SECRET)) return
  writeFileSync(target, content.replace(PLACEHOLDER_SECRET, randomBytes(48).toString('hex')))
  console.log(`${isNew ? 'Created backend/.env with' : 'Gave backend/.env'} a random secret`)
}

function migrateDatabase() {
  const alembic = ['-m', 'alembic']
  const options = { cwd: BACKEND, encoding: 'utf8', stdio: 'pipe' }
  const current = spawnSync(PYTHON, [...alembic, 'current'], options)
  if (current.status === 0 && current.stdout.includes('(head)')) return

  // Does nothing when there is no SQLite file yet, or when the database is MySQL.
  const backup = spawnSync(PYTHON, ['-m', 'app.cli', 'backup'], options)
  if (backup.stdout?.startsWith('Backup written')) console.log(backup.stdout.trim())
  console.log('Updating the database')
  run(PYTHON, [...alembic, 'upgrade', 'head'], { cwd: BACKEND })
}

export function setup() {
  mkdirSync(STATE, { recursive: true })
  installFrontend()
  installBackend()
  prepareEnvFile()
  migrateDatabase()
}
