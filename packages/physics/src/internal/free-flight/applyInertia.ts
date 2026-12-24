/** Find the angular momentum of a turning. */
export function applyInertia(
  inertia: ArrayLike<number>,
  turning: ArrayLike<number>,
): [number, number, number] {
  const [xx, yy, zz, yz, zx, xy]: readonly number[] = [0, 1, 2, 3, 4, 5].map(
    (k) => inertia[k],
  );
  const [x, y, z]: [number, number, number] = [
    turning[0],
    turning[1],
    turning[2],
  ];
  return [
    xx * x + xy * y + zx * z,
    xy * x + yy * y + yz * z,
    zx * x + yz * y + zz * z,
  ];
}
