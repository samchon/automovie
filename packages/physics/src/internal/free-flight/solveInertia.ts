/**
 * Find the turning that has an angular momentum.
 *
 * @param inertia xx, yy, zz, yz, zx, xy.
 * @returns Its three numbers, no number each when the inertia is singular.
 */
export function solveInertia(
  inertia: ArrayLike<number>,
  momentum: ArrayLike<number>,
): [number, number, number] {
  const xx: number = inertia[0]!;
  const yy: number = inertia[1]!;
  const zz: number = inertia[2]!;
  const yz: number = inertia[3]!;
  const zx: number = inertia[4]!;
  const xy: number = inertia[5]!;
  const a: number = yy * zz - yz * yz;
  const b: number = yz * zx - xy * zz;
  const c: number = xy * yz - yy * zx;
  const d: number = xx * zz - zx * zx;
  const e: number = xy * zx - xx * yz;
  const f: number = xx * yy - xy * xy;
  const size: number = xx * a + xy * b + zx * c;
  const x: number = momentum[0]!;
  const y: number = momentum[1]!;
  const z: number = momentum[2]!;
  return [
    (a * x + b * y + c * z) / size,
    (b * x + d * y + e * z) / size,
    (c * x + e * y + f * z) / size,
  ];
}
