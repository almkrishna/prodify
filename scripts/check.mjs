// Every test and check of the project, side by side. Prints details only for what failed.
//
//   npm run check            everything except the browser tests
//   npm run check -- --e2e   the browser tests too
import { spawn } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import path from 'node:path'

import { BACKEND, PYTHON, ROOT, setup } from './lib/setup.mjs'

const PYTEST_GROUPS = 4
/** Half the machine: the checks start threads of their own. */
const MAX_PARALLEL = Math.max(2, Math.floor(availableParallelism() / 2))

const temporary = mkdtempSync(path.join(tmpdir(), 'prodify-check-'))
const bin = (...parts) => path.join(ROOT, 'node_modules', ...parts)
const node = (name, ...args) => ({ name, command: process.execPath, args, cwd: ROOT })
const python = (name, ...args) => ({ name, command: PYTHON, args, cwd: BACKEND })

function pytestJobs() {
  const files = readdirSync(path.join(BACKEND, 'tests')).filter((name) =>
    /^test_.*\.py$/.test(name),
  )
  return Array.from({ length: PYTEST_GROUPS }, (_, group) => {
    const mine = files.filter((_file, index) => index % PYTEST_GROUPS === group)
    return python(
      `backend tests ${group + 1}`,
      ...['-m', 'pytest', '-p', 'no:cacheprovider'],
      ...mine.map((name) => path.join('tests', name)),
    )
  })
}

const jobs = [
  node('types', bin('typescript', 'bin', 'tsc'), '--noEmit'),
  node('build', bin('vite', 'bin', 'vite.js'), 'build', '--outDir', temporary, '--emptyOutDir'),
  ...pytestJobs(),
  node('frontend tests', path.join('scripts', 'vitest.mjs'), 'run'),
  node('lint', bin('oxlint', 'bin', 'oxlint'), '--deny-warnings', 'src', 'scripts'),
  node('format', bin('prettier', 'bin', 'prettier.cjs'), '--check', '.'),
  python('python lint', '-m', 'ruff', 'check', '.'),
  python('python format', '-m', 'ruff', 'format', '--check', '.'),
]

function runJob({ name, command, args, cwd }) {
  const startedAt = Date.now()
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    const output = []
    child.stdout.on('data', (chunk) => output.push(chunk))
    child.stderr.on('data', (chunk) => output.push(chunk))
    child.on('error', (error) => output.push(Buffer.from(String(error))))
    child.on('close', (code) => {
      const seconds = ((Date.now() - startedAt) / 1000).toFixed(1)
      const text = Buffer.concat(output).toString('utf8').trim()
      const summary = /^\d+ passed.*$/m.exec(text)?.[0] ?? /Tests +(.+)$/m.exec(text)?.[1] ?? ''
      console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${name} (${seconds}s) ${summary}`.trimEnd())
      resolve({ name, isOk: code === 0, text })
    })
  })
}

async function runAll(queue) {
  const results = []
  const waiting = [...queue]
  const worker = async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) results.push(await runJob(job))
  }
  await Promise.all(Array.from({ length: MAX_PARALLEL }, worker))
  return results
}

setup()
const results = await runAll(jobs)
if (process.argv.includes('--e2e')) {
  results.push(await runJob(node('browser tests', path.join('scripts', 'e2e.mjs'))))
}
rmSync(temporary, { recursive: true, force: true })

const failed = results.filter((result) => !result.isOk)
for (const { name, text } of failed) console.error(`\n--- ${name} ---\n${text}`)
console.log(failed.length ? `\n${failed.length} of ${results.length} failed.` : '\nAll passed.')
process.exit(failed.length ? 1 : 0)
