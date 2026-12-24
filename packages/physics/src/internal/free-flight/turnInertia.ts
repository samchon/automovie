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
  const [xx, yy, zz, yz, zx, xy]: readonly number[] = [0, 1, 2, 3, 4, 5].map(
    (k) => shape[at + k],
  );
  const full: readonly number[] = [xx, xy, zx, xy, yy, yz, zx, yz, zz];
  const read = (row: number, column: number): number => {
    let sum: number = 0;
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j)
      sum += turn[3 * row +
      i] * full[3 * i +
      j] * turn[3 * column +
      j];
    return sum;
  };
  return Float64Array.of(
    read(0, 0),
    read(1, 1),
    read(2, 2),
    read(1, 2),
    read(2, 0),
    read(0, 1),
  );
}
