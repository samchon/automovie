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
  const [xx, yy, zz, yz, zx, xy]: readonly number[] = [0, 1, 2, 3, 4, 5].map(
    (k) => inertia[k],
  );
  const [a, b, c]: [number, number, number] = [
    yy * zz - yz * yz,
    yz * zx - xy * zz,
    xy * yz - yy * zx,
  ];
  const [d, e, f]: [number, number, number] = [
    xx * zz - zx * zx,
    xy * zx - xx * yz,
    xx * yy - xy * xy,
  ];
  const size: number = xx * a + xy * b + zx * c;
  const [x, y, z]: [number, number, number] = [
    momentum[0],
    momentum[1],
    momentum[2],
  ];
  return [
    (a * x + b * y + c * z) / size,
    (b * x + d * y + e * z) / size,
    (c * x + e * y + f * z) / size,
  ];
}
