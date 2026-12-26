/**
 * Turn an inertia out of the axes of a body into those of the world.
 *
 * @param shape Its xx, yy, zz, yz, zx, xy from `at` on.
 * @param turn A rotation, row by row.
 */
export function turnInertia(
  shape: ArrayLike<number>,
  at: number,
  turn: ArrayLike<number>,
): Float64Array {
  const xx: number = shape[at];
  const yy: number = shape[at + 1];
  const zz: number = shape[at + 2];
  const yz: number = shape[at + 3];
  const zx: number = shape[at + 4];
  const xy: number = shape[at + 5];
  const out: Float64Array = new Float64Array(6);
  for (let k: number = 0; k < 6; ++k) {
    // The rows and columns of xx, yy, zz, yz, zx and xy.
    const row: number = k < 3 ? 3 * k : 3 * ((k + 1) % 3);
    const column: number = k < 3 ? 3 * k : 3 * ((k + 2) % 3);
    const a: number = turn[row];
    const b: number = turn[row + 1];
    const c: number = turn[row + 2];
    const x: number = turn[column];
    const y: number = turn[column + 1];
    const z: number = turn[column + 2];
    out[k] = a * xx * x + a * xy * y + a * zx * z +
      b * xy * x + b * yy * y + b * yz * z +
      c * zx * x + c * yz * y + c * zz * z;
  }
  return out;
}
