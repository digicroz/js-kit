// Runs Vitest from the correctly cased working directory.
// On Windows, starting in "c:\..." instead of "C:\..." makes Vitest load twice
// and fail every file with "No test suite found".
import { spawnSync } from "node:child_process"
import { realpathSync } from "node:fs"
import { join } from "node:path"

const cwd = realpathSync.native(process.cwd())
const vitest = join(cwd, "node_modules", "vitest", "vitest.mjs")
const { status, error } = spawnSync(
  process.execPath,
  [vitest, ...process.argv.slice(2)],
  { cwd, stdio: "inherit" },
)

if (error) throw error
process.exit(status ?? 1)
