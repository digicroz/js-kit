import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { check } from "recheck"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { getHashedFilename } from "../file"
import { isValidName, normalizeName } from "../name"
import { convertToSlug, isValidSlug } from "../slug"
import {
  capitalizeWords,
  convertCamelToNormalCapitalized,
  toCamelCase,
  toSnakeCase,
} from "../string"

// Finds regexes whose running time can blow up on hostile input (ReDoS).
// Many patterns are built at runtime, so record the ones that really run.

const recorded = new Map<string, RegExp>()

const record = async (run: () => unknown) => {
  const proto = RegExp.prototype as unknown as Record<PropertyKey, unknown>
  const names = ["test", "exec", Symbol.replace, Symbol.split, Symbol.match]
  const originals = names.map((name) => [name, proto[name]] as const)
  for (const [name, original] of originals) {
    proto[name] = function (this: RegExp, ...args: unknown[]) {
      recorded.set(String(this), this)
      return (original as (...a: unknown[]) => unknown).apply(this, args)
    }
  }
  try {
    await run()
  } finally {
    for (const [name, original] of originals) proto[name] = original
  }
}

const isSafe = async (regex: RegExp) =>
  (await check(regex.source, regex.flags)).status === "safe"

describe("regular expressions", () => {
  beforeAll(() =>
    record(async () => {
      const text = "Hello_world Foo.bar-XMLParser"
      for (const allowDots of [false, true]) {
        isValidSlug(text, { allowDots })
        for (const separator of ["-", "_", "."]) {
          convertToSlug(text, { allowDots, separator })
        }
      }
      for (const allowedSpecialChars of [[" "], [" ", "-", ".", "'"]]) {
        isValidName(text, { allowedSpecialChars })
        normalizeName(text, { allowedSpecialChars })
      }
      capitalizeWords(text)
      convertCamelToNormalCapitalized(text)
      toCamelCase(text)
      toSnakeCase(text)
      await getHashedFilename(new Uint8Array([1]), "a.png")
    }),
  )
  afterAll(() => recorded.clear())

  it("detects the slow pattern toSnakeCase used to have", async () => {
    expect(await isSafe(/([A-Z]+)([A-Z][a-z])/g)).toBe(false)
  })

  it("records every regex literal in src", () => {
    const root = join(import.meta.dirname, "..")
    const literals = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"))
      .flatMap((file) => readFileSync(join(root, file), "utf8").split("\n"))
      .filter((line) => !/^\s*(?:\/\/|\/?\*)/.test(line))
      .flatMap((line) => [
        ...line.matchAll(
          /(?:[(=,:]\s*)(\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\[])+\/[a-z]*)/g,
        ),
      ])
      .map((match) => match[1])

    expect(literals.length).toBeGreaterThan(5)
    expect(literals.filter((literal) => !recorded.has(literal!))).toEqual([])
  })

  it("has no regex that can run in more than linear time", async () => {
    const results = await Promise.all(
      [...recorded.values()].map(async (regex) => ({
        regex: String(regex),
        safe: await isSafe(regex),
      })),
    )
    expect(results.length).toBeGreaterThan(10)
    expect(results.filter((r) => !r.safe).map((r) => r.regex)).toEqual([])
  }, 60_000)
})
