import { hasConvertibleKeys, setOwnKey } from "./objectHelpers"

// camelCase → snake_case (string)
type CamelToSnake<S extends string> = S extends `${infer T}${infer U}`
  ? U extends Uncapitalize<U>
    ? `${Lowercase<T>}${CamelToSnake<U>}`
    : `${Lowercase<T>}_${CamelToSnake<U>}`
  : S

export type ToSnakeCaseResult<T extends string> = CamelToSnake<T>
// object keys
export type ObjectKeysToSnakeCaseResult<T> = {
  [
    K in keyof T as CamelToSnake<Extract<K, string>>
  ]: T[K] extends readonly unknown[]
    ? ObjectKeysToSnakeCaseResult<T[K][number]>[]
    : T[K] extends object
      ? ObjectKeysToSnakeCaseResult<T[K]>
      : T[K]
}

/**
 * Converts a camelCase string to snake_case
 * Handles leading uppercase letters correctly
 *
 * @example
 * toSnakeCase('myVariable') // 'my_variable'
 * toSnakeCase('MyVariable') // 'my_variable'
 * toSnakeCase('XMLParser') // 'xml_parser'
 */
export const toSnakeCase = <T extends string>(
  value: T,
): ToSnakeCaseResult<T> => {
  return (
    value
      // Handle consecutive caps like XMLParser. The lookahead keeps this linear:
      // matching the whole run of capitals is quadratic on long input
      .replace(/([A-Z])(?=[A-Z][a-z])/g, "$1_")
      .replace(/([a-z\d])([A-Z])/g, "$1_$2") // Handle normal camelCase
      .toLowerCase() as ToSnakeCaseResult<T>
  )
}

const convertKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map((item) => convertKeys(item))
  if (!hasConvertibleKeys(value)) return value

  const result: Record<string, unknown> = {}
  for (const key of Object.keys(value)) {
    setOwnKey(result, toSnakeCase(key), convertKeys(value[key]))
  }
  return result
}

/**
 * Converts all keys in an object from camelCase to snake_case recursively
 * Handles nested objects and arrays. Built-ins (Date, Map, URL...) are kept as is
 *
 * @example
 * objectKeysToSnakeCase({ firstName: 'John', userInfo: { phoneNumber: '123' } })
 * // { first_name: 'John', user_info: { phone_number: '123' } }
 */
// oxlint-disable-next-line typescript/no-explicit-any -- interfaces aren't assignable to Record<string, unknown>
export function objectKeysToSnakeCase<T extends Record<string, any>>(
  obj: T,
): ObjectKeysToSnakeCaseResult<T> {
  return convertKeys(obj) as ObjectKeysToSnakeCaseResult<T>
}
