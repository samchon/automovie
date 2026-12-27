/** Magnitude of the cross product of two edges of an indexed triangle, in square metres. */
export function measureDoubleArea(
  places: Float64Array,
  a: number,
  b: number,
  c: number,
): number {
  const ux = places[3 * b]! - places[3 * a]!;
  const uy = places[3 * b + 1]! - places[3 * a + 1]!;
  const uz = places[3 * b + 2]! - places[3 * a + 2]!;
  const vx = places[3 * c]! - places[3 * a]!;
  const vy = places[3 * c + 1]! - places[3 * a + 1]!;
  const vz = places[3 * c + 2]! - places[3 * a + 2]!;
  const x = uy * vz - uz * vy;
  const y = uz * vx - ux * vz;
  const z = ux * vy - uy * vx;
  return Math.sqrt(x * x + y * y + z * z);
}
