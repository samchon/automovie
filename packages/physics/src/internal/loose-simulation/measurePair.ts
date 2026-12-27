/** Distance in metres between two mesh points. */
export function measurePair(
  places: Float64Array,
  a: number,
  b: number,
): number {
  const x: number = places[3 * a]! - places[3 * b]!;
  const y: number = places[3 * a + 1]! - places[3 * b + 1]!;
  const z: number = places[3 * a + 2]! - places[3 * b + 2]!;
  return Math.sqrt(x * x + y * y + z * z);
}
