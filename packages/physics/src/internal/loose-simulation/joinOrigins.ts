/**
 * Trace points through two changes that follow each other.
 *
 * A new point lies on a side or in a triangle of the mesh before, and so in one cell of
 * every mesh before that. So three origins are enough for a cord and a sheet. A volume is divided only where
 * they are. Of a point with more the three heaviest are kept, whose weights are 1 together again.
 *
 * @param first Origins of the points between both changes.
 * @param second Origins of the points behind both, in the numbers of those between.
 */
export function joinOrigins(first: IOrigins, second: IOrigins): IOrigins {
  const points: Uint32Array = new Uint32Array(second.points.length);
  const weights: Float64Array = new Float64Array(second.points.length);
  for (let at: number = 0; at < points.length; at += 3) {
    const sums: Map<number, number> = new Map();
    for (let k: number = at; k < at + 3; ++k)
      for (
        let from: number = 3 *
        second.points[k];
        from < 3 * second.points[k] + 3;
        ++from
      ) {
        const share: number = second.weights[k] * first.weights[from];
        if (share !== 0)
          sums.set(first.points[from], (sums.get(first.points[from]) ?? 0) + share);
      }
    const most: readonly (readonly [number, number])[] = [...sums].sort((
      a,
      b,
    ) => b[1] - a[1] || a[0] - b[0]).slice(
      0,
      3,
    );
    const whole: number =
      sums.size > 3 ? most.reduce((sum, [, weight]) => sum + weight, 0) : 1;
    for (let k: number = 0; k < 3; ++k) {
      const [point, weight]: readonly [number, number] = most[k] ??
        [most[0][0], 0];
      points[at + k] = point;
      weights[at + k] = weight / whole;
    }
  }
  return { points, weights };
}

/** Three origins with weights for each point. */
interface IOrigins {
  readonly points: Uint32Array;
  readonly weights: Float64Array;
}
