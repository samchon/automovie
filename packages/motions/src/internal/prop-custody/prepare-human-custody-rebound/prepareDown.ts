/**
 * The vertical velocity that falls a height, negative down, in `t` seconds.
 */
export function prepareDown(height: number, g: number): (t: number) => number {
  return (t: number): number => (height + 0.5 * g * t * t) / t;
}
