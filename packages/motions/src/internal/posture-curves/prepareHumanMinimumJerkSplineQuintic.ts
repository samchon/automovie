/**
 * The quintic Hermite between two via points at a share of their interval.
 * Parameter p0: The first point.
 * Parameter p1: The second point.
 * Parameter v0: The first point's velocity.
 * Parameter v1: The second point's velocity.
 * Parameter a0: The first point's acceleration.
 * Parameter a1: The second point's acceleration.
 * Parameter h: The interval, seconds.
 * Returns: The reader of the coordinates at a share of the interval, 0 to 1.
 */
export function prepareHumanMinimumJerkSplineQuintic(
  p0: readonly number[],
  p1: readonly number[],
  v0: readonly number[],
  v1: readonly number[],
  a0: readonly number[],
  a1: readonly number[],
  h: number,
): (u: number) => number[] {
  return (u: number): number[] => {
    const u2: number = u * u;
    const u3: number = u2 * u;
    const u4: number = u3 * u;
    const u5: number = u4 * u;
    const h0: number = 1 - 10 * u3 + 15 * u4 - 6 * u5;
    const h1: number = u - 6 * u3 + 8 * u4 - 3 * u5;
    const h2: number = 0.5 * u2 - 1.5 * u3 + 1.5 * u4 - 0.5 * u5;
    const h3: number = 0.5 * u3 - u4 + 0.5 * u5;
    const h4: number = -4 * u3 + 7 * u4 - 3 * u5;
    const h5: number = 10 * u3 - 15 * u4 + 6 * u5;
    return p0.map(
      (v: number, c: number): number =>
        h0 * v +
        h1 * h * v0[c]! +
        h2 * h * h * a0[c]! +
        h3 * h * h * a1[c]! +
        h4 * h * v1[c]! +
        h5 * p1[c]!,
    );
  };
}
