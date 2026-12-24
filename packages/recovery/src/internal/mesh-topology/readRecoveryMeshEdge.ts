/**
 * The two vertex addresses of an edge key, the smaller one first.
 *
 * @param key A key from `keyRecoveryMeshEdge`.
 */
export function readRecoveryMeshEdge(key: number): [number, number] {
  // The square root of a key can round up to the next integer.
  let high: number = Math.floor(Math.sqrt(key));
  if (high * high > key) high--;
  return [key - high * high, high];
}
