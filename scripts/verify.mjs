// Runs every check CI runs. Independent checks run at the same time; output is
// shown only for the ones that fail.
import { spawn } from "node:child_process"

const steps = [
  "npm run fmt:check",
  "npm run lint",
  "npm run typecheck",
  "npm run test:coverage",
  "npm run build && npm run check:exports",
]

const run = (command) =>
  new Promise((resolve) => {
    let output = ""
    const child = spawn(command, { shell: true })
    child.stdout.on("data", (data) => (output += data))
    child.stderr.on("data", (data) => (output += data))
    child.on("error", (error) => (output += error.message))
    child.on("close", (code) => {
      console.log(`${code === 0 ? "pass" : "FAIL"}  ${command}`)
      resolve({ command, output, ok: code === 0 })
    })
  })

const failed = (await Promise.all(steps.map(run))).filter((step) => !step.ok)
for (const { command, output } of failed) {
  console.error(`\n--- ${command}\n${output}`)
}
process.exit(failed.length > 0 ? 1 : 0)
