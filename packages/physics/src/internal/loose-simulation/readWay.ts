/** Read the unit direction from one point to another, and their distance. */
export function readWay(
  places: ArrayLike<number>,
  from: number,
  to: number,
): { readonly unit: readonly [number, number, number]; readonly length: number } {
  const x: number = places[3 * to] - places[3 * from];
  const y: number = places[3 * to + 1] - places[3 * from + 1];
  const z: number = places[3 * to + 2] - places[3 * from + 2];
  const length: number = Math.sqrt(x * x + y * y + z * z);
  return { unit: [x / length, y / length, z / length], length };
}
