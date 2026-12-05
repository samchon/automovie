/**
 * An angle wrapped to (-180, 180] degrees.
 */
export function wrap(degrees: number): number {
  return degrees - 360 * Math.ceil((degrees - 180) / 360);
}
