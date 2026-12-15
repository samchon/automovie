import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import type { IHumanKeyReader } from "./IHumanKeyReader";
import type { IKey } from "./prepare-human-curve/IKey";

/**
 * Encode admitted scalar or vector keys in ascending powers of local seconds.
 *
 * Use the core's limited tangents on each side of a key. An impact may
 * change the outgoing velocity while keeping the arrival velocity intact.
 */
export function encodeHumanPolynomial(
  times: readonly number[],
  keys: readonly IKey[],
  width: 1 | 3,
  at: (time: number, key: number) => readonly number[],
  rate: NonNullable<IHumanKeyReader["rate"]>,
  rootStops: boolean,
): IAutoMovieMotionHumanPreparedCurve {
  let from: readonly number[] = at(times[0]!, 0);
  if (times.length === 1)
    return { times, width, degree: 0, coefficients: from };
  const degree: 3 | 5 = keys.some(
    (key: IKey, i: number): boolean =>
      i > 0 && key.type === "stop" && keys[i - 1]!.type === "stop",
  ) ? 5 : 3;
  const coefficients: number[] = [];
  let minimumJerk: boolean = rootStops && width === 3;
  for (let i: number = 1; i < times.length; ++i) {
    const start: number = times[i - 1]!;
    const end: number = times[i]!;
    const h: number = end - start;
    const to: readonly number[] = at(end, i);
    if (keys[i - 1]!.type === "stop" && keys[i]!.type === "stop") {
      // Flash and Hogan (1985). Keep the root's division order so a
      // constant translation leaves shared displacements unchanged.
      for (let axis: number = 0; axis < width; ++axis) {
        const y: number = from[axis]!;
        const scale: number = (to[axis]! - y) / h / h / h;
        coefficients.push(y, 0, 0, 10 * scale, -15 * scale / h, 6 * scale / h / h);
      }
    } else {
      minimumJerk = false;
      const outgoing: readonly number[] = rate(start, false);
      const incoming: readonly number[] = rate(end, true);
      // Solve the two endpoint equations for t² and t³ as in SciPy
      // CubicHermiteSpline (e29dcb65a204, scipy/interpolate/_cubic.py).
      for (let axis: number = 0; axis < width; ++axis) {
        const y: number = from[axis]!;
        const velocity: number = outgoing[axis]!;
        const slope: number = (to[axis]! - y) / h;
        const q: number = (velocity + incoming[axis]! - 2 * slope) / h;
        coefficients.push(y, velocity, (slope - velocity) / h - q, q / h);
        if (degree === 5) coefficients.push(0, 0);
      }
    }
    from = to;
  }
  return {
    times, width, degree, coefficients,
    ...(minimumJerk ? { minimumJerk: true } : {}),
  };
}
