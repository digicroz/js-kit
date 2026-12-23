/**
 * True for objects whose keys should be converted: plain objects and class
 * instances. False for built-ins such as Date, Map, URL and typed arrays, which
 * would lose their data if they were rebuilt key by key.
 */
export const hasConvertibleKeys = (
  value: unknown,
): value is Record<string, unknown> => {
  if (value === null || typeof value !== "object") return false
  const proto: unknown = Object.getPrototypeOf(value)
  return (
    proto === null ||
    proto === Object.prototype ||
    Object.prototype.toString.call(value) === "[object Object]"
  )
}

/**
 * Sets a key as ordinary data. Plain assignment to "__proto__" would replace
 * the object's prototype, letting untrusted JSON inject inherited properties.
 */
export const setOwnKey = (
  target: Record<string, unknown>,
  key: string,
  value: unknown,
): void => {
  if (key === "__proto__") {
    Object.defineProperty(target, key, {
      value,
      configurable: true,
      enumerable: true,
      writable: true,
    })
  } else {
    target[key] = value
  }
}
