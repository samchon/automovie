/** Write the quaternion of the least turn that takes one unit direction into another. */
export function turnBetween(
  from: readonly number[],
  to: readonly number[],
): [number, number, number, number] {
  const [x, y, z]: readonly number[] = [
    from[1] * to[2] - from[2] * to[1],
    from[2] * to[0] - from[0] * to[2],
    from[0] * to[1] - from[1] * to[0],
  ];
  const w: number = 1 + from[0] * to[0] + from[1] * to[1] + from[2] * to[2];
  const size: number = Math.sqrt(x * x + y * y + z * z + w * w);
  if (size > 0) return [x / size, y / size, z / size, w / size];
  // Straight back every half turn about a direction across is as short. The axis is the one farthest off.
  const [a, b, c]: readonly number[] = from.map(Math.abs);
  const across: readonly number[] = a <= b && a <= c
    ? [0, -from[2], from[1]]
    : b <= c
      ? [from[2], 0, -from[0]]
      : [-from[1], from[0], 0];
  const wide: number = Math.sqrt(
    across[0] * across[0] + across[1] * across[1] + across[2] * across[2],
  );
  return [across[0] / wide, across[1] / wide, across[2] / wide, 0];
}
