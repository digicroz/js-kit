type CryptoLike = {
  getRandomValues: <T extends ArrayBufferView>(array: T) => T
}

// getRandomValues accepts at most 65,536 bytes per call, and each float uses 8
const MAX_FLOATS_PER_CALL = 8192

/**
 * Uniform random floats in [0, 1), like calling Math.random() `count` times.
 * Uses the platform CSPRNG (Web Crypto, global in browsers and Node 19+).
 * Falls back to Math.random() only where no Web Crypto exists (e.g. React Native
 * without a polyfill), so the result is NOT guaranteed secure on those runtimes.
 *
 * Asking for many at once is much faster than many single calls.
 */
export const secureRandoms = (count: number): number[] => {
  const webCrypto = (globalThis as { crypto?: CryptoLike }).crypto
  if (webCrypto === undefined) {
    return Array.from({ length: count }, () => Math.random())
  }
  const result: number[] = []
  while (result.length < count) {
    const batch = Math.min(count - result.length, MAX_FLOATS_PER_CALL)
    const buf = new Uint32Array(batch * 2)
    webCrypto.getRandomValues(buf)
    for (let i = 0; i < buf.length; i += 2) {
      // 27 + 26 = 53 random bits, same resolution as a double mantissa
      result.push(
        ((buf[i]! >>> 5) * 67108864 + (buf[i + 1]! >>> 6)) / 9007199254740992,
      )
    }
  }
  return result
}

/** A single uniform random float in [0, 1). See secureRandoms. */
export const secureRandom = (): number => secureRandoms(1)[0]!
