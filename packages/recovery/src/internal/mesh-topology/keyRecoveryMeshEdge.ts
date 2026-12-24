/**
 * Name an undirected mesh edge by one number.
 *
 * The pair `lo <= hi` maps to `hi * hi + lo`, one distinct integer for each
 * pair, whatever the vertex count. It stays exact in binary64 for every mesh
 * below 94 million vertices. An edge from a vertex to itself has its own key.
 *
 * @param a One vertex address, a nonnegative integer.
 * @param b The other vertex address; the order does not matter.
 * @returns The key; `readRecoveryMeshEdge` gives the pair back.
 */
export function keyRecoveryMeshEdge(a: number, b: number): number {
  return a < b ? b * b + a : a * a + b;
}
