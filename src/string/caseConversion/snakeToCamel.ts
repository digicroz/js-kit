import { hasConvertibleKeys, setOwnKey } from "./objectHelpers"

// Convert snake_case string to camelCase
type SnakeToCamel<S extends string> = S extends `${infer T}_${infer U}`
  ? `${T}${Capitalize<SnakeToCamel<U>>}`
  : S

export type ToCamelCaseResult<T extends string> = SnakeToCamel<T>

export type ObjectKeysToCamelCaseResult<
  T,
  IgnoredPaths extends string = never,
  CurrentPath extends string = "",
> = T extends readonly unknown[]
  ? ObjectKeysToCamelCaseResult<T[number], IgnoredPaths, CurrentPath>[]
  : T extends Date | RegExp | Function
    ? T
    : T extends object
      ? {
          [
            K in keyof T as SnakeToCamel<Extract<K, string>>
          ]: `${CurrentPath}${CurrentPath extends "" ? "" : "."}${Extract<K, string>}` extends IgnoredPaths
            ? T[K]
            : ObjectKeysToCamelCaseResult<
                T[K],
                IgnoredPaths,
                `${CurrentPath}${CurrentPath extends "" ? "" : "."}${Extract<K, string>}`
              >
        }
      : T

/**
 * Converts a snake_case string to camelCase
 */
export const toCamelCase = <T extends string>(str: T): ToCamelCaseResult<T> => {
  return str.replace(/_([a-z])/g, (_, char: string) =>
    char.toUpperCase(),
  ) as ToCamelCaseResult<T>
}

type Options<Paths extends string = string> = {
  ignoredPaths?: readonly Paths[] | undefined
}

const convertKeys = (
  value: unknown,
  ignoredPaths: readonly string[],
  currentPath: string,
): unknown => {
  if (Array.isArray(value)) {
    return value.map((item, index) =>
      convertKeys(item, ignoredPaths, `${currentPath}[${index}]`),
    )
  }
  if (!hasConvertibleKeys(value)) return value

  const result: Record<string, unknown> = {}
  for (const key of Object.keys(value)) {
    const path = currentPath ? `${currentPath}.${key}` : key
    const isIgnored = ignoredPaths.some(
      (ignored) => path === ignored || path.startsWith(`${ignored}.`),
    )
    setOwnKey(
      result,
      toCamelCase(key),
      isIgnored ? value[key] : convertKeys(value[key], ignoredPaths, path),
    )
  }
  return result
}

/**
 * Converts all keys in an object from snake_case to camelCase recursively.
 * Built-ins (Date, Map, URL...) are kept as is
 */
export function objectKeysToCamelCase<
  // oxlint-disable-next-line typescript/no-explicit-any -- interfaces aren't assignable to Record<string, unknown>
  T extends Record<string, any>,
  IgnoredPaths extends string = never,
>(
  obj: T,
  options?: Options<IgnoredPaths>,
  currentPath: string = "",
): ObjectKeysToCamelCaseResult<T, IgnoredPaths> {
  return convertKeys(
    obj,
    options?.ignoredPaths ?? [],
    currentPath,
  ) as ObjectKeysToCamelCaseResult<T, IgnoredPaths>
}
