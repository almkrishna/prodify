// Starts Vitest from the real path of the project. A Windows terminal can sit in "d:\..."
// while Node resolves files to "D:\..."; Vitest then loads twice and every file fails.
import { spawnSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { join } from 'node:path'

const root = realpathSync.native(process.cwd())
const vitest = join(root, 'node_modules', 'vitest', 'vitest.mjs')
const { status } = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
})
process.exit(status ?? 1)
