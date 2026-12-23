// Checks the built package the way consumers see it: every module in src has a
// subpath export, every exported file exists, and import and require both load it
// and expose the same names. Run after "npm run build".
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"

const root = new URL("../", import.meta.url)
const require = createRequire(import.meta.url)
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"))
const problems = []

for (const entry of readdirSync(new URL("src/", root))) {
  if (!existsSync(new URL(`src/${entry}/index.ts`, root))) continue
  if (!pkg.exports[`./${entry}`]) problems.push(`./${entry} is not exported`)
  if (!pkg.typesVersions["*"][entry]) {
    problems.push(`${entry} is missing from typesVersions`)
  }
}

const filesIn = (target) =>
  typeof target === "string" ? [target] : Object.values(target).flatMap(filesIn)

for (const [subpath, target] of Object.entries(pkg.exports)) {
  const missing = filesIn(target).filter((f) => !existsSync(new URL(f, root)))
  problems.push(...missing.map((file) => `${subpath}: ${file} does not exist`))
  if (missing.length > 0 || subpath === "./package.json") continue

  const id = pkg.name + subpath.slice(1)
  try {
    const names = (module) =>
      Object.keys(module)
        .filter((name) => name !== "default" && name !== "module.exports")
        .sort()
        .join()
    if (names(await import(id)) !== names(require(id))) {
      problems.push(`${subpath}: import and require expose different names`)
    }
  } catch (error) {
    problems.push(`${subpath}: ${error.message}`)
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"))
  process.exit(1)
}
console.log(`${Object.keys(pkg.exports).length} exports OK`)
