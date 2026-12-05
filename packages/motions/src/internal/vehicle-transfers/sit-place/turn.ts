/**
 * An angle wrapped into (-180, 180].
 * Parameter degrees: The angle.
 * Returns: The same turn within (-180, 180].
 */
export function turn(degrees: number): number {
  let a: number = degrees % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return a;
}
