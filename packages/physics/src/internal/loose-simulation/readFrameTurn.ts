/**
 * Read the unit quaternion of the rotation of a frame.
 *
 * The greatest of its four numbers is found first, so nothing is divided by a small one.
 *
 * @reference Shepperd, Quaternion from rotation matrix, Journal of Guidance and Control 1,
 *   1978.
 */
export function readFrameTurn(
  frame: Float64Array,
): [number, number, number, number] {
  const [xx, xy, xz, yx, yy, yz, zx, zy, zz] = frame.subarray(3, 12);
  const squares: readonly number[] = [
    1 + xx - yy - zz,
    1 - xx + yy - zz,
    1 - xx - yy + zz,
    1 + xx + yy + zz,
  ];
  const most: number = squares.indexOf(Math.max(...squares));
  const size: number = Math.sqrt(squares[most]);
  const half: number = 1 / 2 / size;
  if (most === 0)
    return [size / 2, half * (xy + yx), half * (xz + zx), half * (zy - yz)];
  if (most === 1)
    return [half * (xy + yx), size / 2, half * (yz + zy), half * (xz - zx)];
  if (most === 2)
    return [half * (xz + zx), half * (yz + zy), size / 2, half * (yx - xy)];
  return [half * (zy - yz), half * (xz - zx), half * (yx - xy), size / 2];
}
