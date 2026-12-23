import { describe, expect, expectTypeOf, it } from "vitest"
import { parseEnumValue } from "../enum"
import { stdResponse, type StdError, type StdSuccess } from "../std-response"
import {
  objectKeysToCamelCase,
  objectKeysToSnakeCase,
  toCamelCase,
  toSnakeCase,
} from "../string"

// Each case checks the type and the runtime value of the same call. Types are
// checked by "npm run typecheck", values by "npm test".

describe("types match runtime values", () => {
  it("case conversion of strings", () => {
    const camel = toCamelCase("first_name")
    expectTypeOf(camel).toEqualTypeOf<"firstName">()
    expect(camel).toBe("firstName")

    const snake = toSnakeCase("firstName")
    expectTypeOf(snake).toEqualTypeOf<"first_name">()
    expect(snake).toBe("first_name")
  })

  it("case conversion of nested keys", () => {
    const date = new Date(0)
    const camel = objectKeysToCamelCase({
      created_at: date,
      user_list: [{ first_name: "A" }],
    })
    expectTypeOf(camel.createdAt).toEqualTypeOf<Date>()
    expectTypeOf(camel.userList[0]!.firstName).toEqualTypeOf<string>()
    expect(camel).toEqual({ createdAt: date, userList: [{ firstName: "A" }] })

    const snake = objectKeysToSnakeCase({ userList: [{ firstName: "A" }] })
    expectTypeOf(snake.user_list[0]!.first_name).toEqualTypeOf<string>()
    expect(snake).toEqual({ user_list: [{ first_name: "A" }] })
  })

  it("enums and responses", () => {
    const status = parseEnumValue(["on", "off"] as const, "on")
    expectTypeOf(status).toEqualTypeOf<"on" | "off" | undefined>()
    expect(status).toBe("on")

    expectTypeOf(stdResponse.success(1)).toEqualTypeOf<StdSuccess<number>>()
    expectTypeOf(stdResponse.error("E")).toEqualTypeOf<StdError<"E">>()
  })
})

// Fixing these types can cause compile errors for consumers, so they wait for a
// minor release. Once one is fixed, its @ts-expect-error fails the typecheck:
// remove that comment and move the case up.
describe("known type mismatches", () => {
  it("toCamelCase keeps an underscore before a digit", () => {
    const value = toCamelCase("address_1")
    // @ts-expect-error the type says "address1"
    expectTypeOf(value).toEqualTypeOf<"address_1">()
    expect(value).toBe("address_1")
  })

  it("toSnakeCase treats a run of capitals as one word", () => {
    const value = toSnakeCase("userID")
    // @ts-expect-error the type says "user_i_d"
    expectTypeOf(value).toEqualTypeOf<"user_id">()
    expect(value).toBe("user_id")
  })

  it("objectKeysToSnakeCase returns dates unchanged", () => {
    const value = objectKeysToSnakeCase({ createdAt: new Date(0) }).created_at
    // @ts-expect-error the type is an object with converted Date method names
    expectTypeOf(value).toEqualTypeOf<Date>()
    expect(value).toBeInstanceOf(Date)
  })

  it("ignoredPaths does not match keys inside arrays", () => {
    const value = objectKeysToCamelCase(
      { items: [{ meta_x: { a_b: 1 } }] },
      { ignoredPaths: ["items.meta_x"] },
    ).items[0]!.metaX
    // @ts-expect-error the type says the keys are left alone
    expectTypeOf(value).toEqualTypeOf<{ aB: number }>()
    expect(value).toEqual({ aB: 1 })
  })
})
