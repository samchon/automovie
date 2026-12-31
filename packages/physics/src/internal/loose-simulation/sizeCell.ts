/** Read six times the signed volume between four points. */
export function sizeCell(
  places: Float64Array,
  a: number,
  b: number,
  c: number,
  d: number,
): number {
  const base = 3 * a;
  const x = places[base]!;
  const y = places[base + 1]!;
  const z = places[base + 2]!;
  const ux = places[3 * b]! - x;
  const uy = places[3 * b + 1]! - y;
  const uz = places[3 * b + 2]! - z;
  const vx = places[3 * c]! - x;
  const vy = places[3 * c + 1]! - y;
  const vz = places[3 * c + 2]! - z;
  const wx = places[3 * d]! - x;
  const wy = places[3 * d + 1]! - y;
  const wz = places[3 * d + 2]! - z;
  return ux * (vy * wz - vz * wy) +
    uy * (vz * wx - vx * wz) +
    uz * (vx * wy - vy * wx);
}
