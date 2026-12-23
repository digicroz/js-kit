import { describe, expect, it } from "vitest"
import { isValidName, normalizeName } from "../name"
import { convertToSlug, isValidSlug } from "../slug"
import { toCamelCase, toSnakeCase } from "../string"

// Exhaustive within the bound: every string of up to MAX_LENGTH characters from
// ALPHABET is tried. Nothing is claimed about longer strings.
const ALPHABET = ["a", "A", "1", "_", "-", "."]
const MAX_LENGTH = 6

const inputs: string[] = [""]
for (let start = 0, length = 1; length <= MAX_LENGTH; length++) {
  const end = inputs.length
  for (let i = start; i < end; i++) {
    for (const char of ALPHABET) inputs.push(inputs[i] + char)
  }
  start = end
}

// Collecting failures is much faster than one expect() per input
const failures = (holds: (input: string) => boolean) =>
  inputs.filter((input) => !holds(input)).slice(0, 5)

describe(`every string of up to ${MAX_LENGTH} characters`, () => {
  it("covers the whole input space", () => {
    expect(new Set(inputs).size).toBe(55987)
  })

  it.each([false, true])("convertToSlug is valid (allowDots: %s)", (dots) => {
    const options = { allowDots: dots }
    expect(
      failures((input) => {
        const slug = convertToSlug(input, options)
        return (
          (slug === "" || isValidSlug(slug, options)) &&
          convertToSlug(slug, options) === slug
        )
      }),
    ).toEqual([])
  })

  it("convertToSlug leaves valid slugs unchanged", () => {
    expect(failures((s) => !isValidSlug(s) || convertToSlug(s) === s)).toEqual(
      [],
    )
  })

  it("normalizeName is empty or valid, and leaves valid names unchanged", () => {
    const options = { allowedSpecialChars: ["-", ".", "_"] }
    expect(
      failures((input) => {
        const name = normalizeName(input, options)
        return (
          (name === "" || isValidName(name, options)) &&
          (!isValidName(input, options) || name === input)
        )
      }),
    ).toEqual([])
  })

  it("toSnakeCase matches the original, slower implementation", () => {
    const original = (value: string) =>
      value
        .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
        .replace(/([a-z\d])([A-Z])/g, "$1_$2")
        .toLowerCase()
    expect(failures((s) => toSnakeCase(s) === original(s))).toEqual([])
  })

  it("toSnakeCase is idempotent", () => {
    expect(
      failures((s) => toSnakeCase(toSnakeCase(s)) === toSnakeCase(s)),
    ).toEqual([])
  })

  it("toCamelCase leaves no underscore before a lowercase letter", () => {
    expect(failures((s) => !/_[a-z]/.test(toCamelCase(s)))).toEqual([])
  })
})
