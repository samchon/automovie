/**
 * Read the one scale of a rigid transform from its sixteen numbers, column by
 * column from the first on. It is negative where the transform mirrors.
 */
export function readSignedScale(e: ArrayLike<number>): number {
  const length: number = Math.sqrt(
    e[0]! * e[0]! + e[1]! * e[1]! + e[2]! * e[2]!,
  );
  const turned: number =
    e[0]! * (e[5]! * e[10]! - e[6]! * e[9]!) +
    e[1]! * (e[6]! * e[8]! - e[4]! * e[10]!) +
    e[2]! * (e[4]! * e[9]! - e[5]! * e[8]!);
  return turned < 0 ? -length : length;
}
