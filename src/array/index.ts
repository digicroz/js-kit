/**
 * Splits an array into chunks of a specified size
 * @param array - The array to chunk
 * @param size - The size of each chunk, a positive integer (or Infinity)
 * @returns An array of chunks
 */
export function chunk<T>(array: T[], size: number): T[][] {
  if (size <= 0) {
    throw new Error("Chunk size must be greater than 0")
  }

  // NaN would silently drop every item, and fractions give uneven chunks
  if (!Number.isInteger(size) && size !== Infinity) {
    throw new Error("Chunk size must be an integer")
  }

  if (array.length === 0) {
    return []
  }

  const chunks: T[][] = []
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size))
  }

  return chunks
}
