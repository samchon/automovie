/** Find the angular momentum of a turning. */
export function applyInertia(
  inertia: ArrayLike<number>,
  turning: ArrayLike<number>,
): [number, number, number] {
  const yz: number = inertia[3];
  const zx: number = inertia[4];
  const xy: number = inertia[5];
  const x: number = turning[0];
  const y: number = turning[1];
  const z: number = turning[2];
  return [
    inertia[0] * x + xy * y + zx * z,
    xy * x + inertia[1] * y + yz * z,
    zx * x + yz * y + inertia[2] * z,
  ];
}
