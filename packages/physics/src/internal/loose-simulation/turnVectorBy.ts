/** Turn a vector by a unit quaternion. */
export function turnVectorBy(
  [x, y, z, w]: readonly number[],
  way: readonly number[],
): readonly [number, number, number] {
  const [a, b, c]: readonly number[] = [
    2 * (y * way[2] - z * way[1]),
    2 * (z * way[0] - x * way[2]),
    2 * (x * way[1] - y * way[0]),
  ];
  return [
    way[0] + w * a + y * c - z * b,
    way[1] + w * b + z * a - x * c,
    way[2] + w * c + x * b - y * a,
  ];
}
