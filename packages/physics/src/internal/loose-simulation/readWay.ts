/** Read the unit direction from one point to another, and their distance. */
export function readWay(
  places: ArrayLike<number>,
  from: number,
  to: number,
): { readonly unit: readonly [number, number, number]; readonly length: number } {
  const [x, y, z]: readonly number[] = [0, 1, 2].map(
    (axis) => places[3 * to + axis] - places[3 * from + axis],
  );
  const length: number = Math.sqrt(x * x + y * y + z * z);
  return { unit: [x / length, y / length, z / length], length };
}
