/** Where a second lies in its cycle, in [0, 1), offset by a ratio of the cycle. */
export function prepareSurfaceSwimPhase(
  period: number,
  offset: number = 0,
): (t: number) => number {
  return (t: number): number => {
    const u: number = t / period + offset;
    return u - Math.floor(u);
  };
}
