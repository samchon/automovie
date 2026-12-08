/**
 * The angle between a straight carrying arm and the pole, radians, at the
 * arm's elevation, radians.
 */
export function prepareAngle(
  shoulder: number,
  reach: number,
  length: number,
): (e: number) => number {
  return (e: number): number =>
    e + Math.asin(Math.min(1, (shoulder + reach * Math.sin(e)) / length));
}
