import * as fc from "fast-check"
import { describe, expect, it } from "vitest"
import { chunk } from "../array"
import { getHashedFilename } from "../file"
import { clamp, inRange } from "../number"
import { convertToSlug, generateUniqueSlug, isValidSlug } from "../slug"
import {
  objectKeysToCamelCase,
  objectKeysToSnakeCase,
  randomStringWithFixedLength,
} from "../string"

// Rules that must hold for any input. fast-check shrinks a failure to a small
// example and prints the seed needed to replay it.

const SPECIAL_KEYS = ["__proto__", "__PROTO__", "constructor", "prototype"]

describe("chunk", () => {
  it("keeps every item in order, in full chunks except the last", async () => {
    await fc.assert(
      fc.property(
        fc.array(fc.anything()),
        fc.integer({ min: 1, max: 50 }),
        (items, size) => {
          const chunks = chunk(items, size)
          expect(chunks.flat(1)).toHaveLength(items.length)
          expect(chunks.flat(1).every((x, i) => Object.is(x, items[i]))).toBe(
            true,
          )
          expect(chunks.slice(0, -1).every((c) => c.length === size)).toBe(true)
          expect(chunks.every((c) => c.length > 0 && c.length <= size)).toBe(
            true,
          )
        },
      ),
    )
  })

  it("rejects every size that is not a positive integer", async () => {
    await fc.assert(
      fc.property(
        fc.oneof(
          fc.constantFrom(NaN, 0, -0, 0.5, 1.5, -Infinity),
          fc.integer({ max: 0 }),
          fc.double().filter((n) => !Number.isInteger(n) && n !== Infinity),
        ),
        (size) => {
          expect(() => chunk([1, 2, 3], size)).toThrow("Chunk size must be")
        },
      ),
    )
  })

  it("still accepts Infinity as 'everything in one chunk'", () => {
    expect(chunk([1, 2, 3], Infinity)).toEqual([[1, 2, 3]])
  })
})

describe("clamp", () => {
  it("stays in bounds and leaves in-range numbers alone", async () => {
    const num = fc.double({ noNaN: true })
    await fc.assert(
      fc.property(num, num, num, (n, a, b) => {
        const [lower, upper] = a <= b ? [a, b] : [b, a]
        const result = clamp(n, lower, upper)
        expect(inRange(result, lower, upper)).toBe(true)
        // === on purpose: -0 and 0 are the same number here
        expect(!inRange(n, lower, upper) || result === n).toBe(true)
      }),
    )
  })
})

describe("slugs", () => {
  const text = fc.oneof(
    fc.string({ unit: "binary" }),
    fc.string({
      unit: fc.constantFrom("a", "Z", "9", "-", ".", "_", " ", "é"),
    }),
  )

  it.each([false, true])(
    "produces an empty or valid slug, and is idempotent (allowDots: %s)",
    async (allowDots) => {
      await fc.assert(
        fc.property(text, (input) => {
          const slug = convertToSlug(input, { allowDots })
          expect(slug === "" || isValidSlug(slug, { allowDots })).toBe(true)
          expect(convertToSlug(slug, { allowDots })).toBe(slug)
        }),
      )
    },
  )

  it("generates the first unused slug", async () => {
    await fc.assert(
      fc.property(fc.uniqueArray(fc.nat({ max: 30 })), (taken) => {
        const existing = taken.map((n) => (n === 0 ? "post" : `post-${n}`))
        const result = generateUniqueSlug("post", existing)
        expect(existing).not.toContain(result)

        const position = result === "post" ? 0 : Number(result.slice(5))
        for (let n = 0; n < position; n++) expect(taken).toContain(n)
      }),
    )
  })
})

describe("object key conversion", () => {
  type Convert = (value: Record<string, unknown>) => unknown
  const converters: [string, Convert][] = [
    ["objectKeysToSnakeCase", objectKeysToSnakeCase],
    ["objectKeysToCamelCase", objectKeysToCamelCase],
  ]

  const key = fc.oneof(fc.string(), fc.constantFrom(...SPECIAL_KEYS))
  // Through JSON.parse, which is how "__proto__" becomes an own key
  const json = fc
    .array(fc.tuple(key, fc.oneof(fc.jsonValue(), fc.constant({ a: 1 }))))
    .map((entries) =>
      JSON.parse(
        `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",")}}`,
      ),
    )

  const hasPlainPrototypes = (value: unknown): boolean => {
    if (value === null || typeof value !== "object") return true
    const expected = Array.isArray(value) ? Array.prototype : Object.prototype
    return (
      Object.getPrototypeOf(value) === expected &&
      Object.keys(value).every((k) =>
        hasPlainPrototypes(Object.getOwnPropertyDescriptor(value, k)?.value),
      )
    )
  }

  it.each(converters)("%s never changes a prototype", async (_, convert) => {
    await fc.assert(
      fc.property(json, (input) => {
        expect(hasPlainPrototypes(convert(input))).toBe(true)
      }),
    )
  })

  it("keeps a __proto__ key as ordinary data", () => {
    const result = objectKeysToSnakeCase(
      JSON.parse('{"__proto__":{"isAdmin":true}}'),
    )
    expect((result as Record<string, unknown>)["is_admin"]).toBeUndefined()
    expect(JSON.stringify(result)).toBe('{"__proto__":{"is_admin":true}}')
  })

  it.each(converters)(
    "%s passes built-in objects through untouched",
    (_, convert) => {
      const values = [
        new Date(0),
        /x/,
        new Map([["aB", 1]]),
        new Set([1]),
        new URL("https://example.com"),
        new Uint8Array([1, 2]),
        Buffer.from("x"),
        new Error("x"),
      ]
      for (const value of values) {
        expect((convert({ value }) as { value: unknown }).value).toBe(value)
      }
    },
  )

  it("still converts class instances and prototype-less objects", () => {
    class User {
      firstName = "A"
    }
    const bare = Object.assign(Object.create(null), { firstName: "A" })
    expect(objectKeysToSnakeCase({ user: new User(), bare })).toEqual({
      user: { first_name: "A" },
      bare: { first_name: "A" },
    })
  })
})

describe("getHashedFilename", () => {
  it("only returns safe characters", async () => {
    const part = fc.oneof(
      fc.string({ unit: "binary" }),
      fc.constantFrom("../", "..\\", "<img>", "\0", "a.b", ".png"),
    )
    await fc.assert(
      fc.asyncProperty(fc.array(part, { maxLength: 6 }), async (parts) => {
        const name = await getHashedFilename(
          new Uint8Array([1]),
          parts.join("."),
        )
        expect(name).toMatch(/^[a-zA-Z0-9.-]+$/)
        expect(name).not.toContain("..")
      }),
    )
  })

  it("keeps the case of a normal extension", async () => {
    expect(await getHashedFilename(new Uint8Array([1]), "a.PNG")).toMatch(
      /\.PNG$/,
    )
  })
})

describe("randomStringWithFixedLength", () => {
  it("has the exact length, including above the 65,536-byte crypto limit", async () => {
    await fc.assert(
      fc.property(fc.integer({ min: 1, max: 20000 }), (length) => {
        expect(randomStringWithFixedLength(length)).toMatch(
          new RegExp(`^[0-9a-z]{${length}}$`),
        )
      }),
      { numRuns: 20, examples: [[8191], [8192], [8193]] },
    )
  })
})
