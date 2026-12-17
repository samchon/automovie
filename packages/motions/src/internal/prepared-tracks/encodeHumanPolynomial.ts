import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import type { IHumanKeyReader } from "./IHumanKeyReader";
import type { IKey } from "./prepare-human-curve/IKey";
import { retainsHumanPolynomial } from "./retainsHumanPolynomial";

/**
 * Encode admitted scalar or vector keys in ascending powers of local seconds.
 *
 * Use the core's limited tangents on each side of a key. An impact may
 * change the outgoing velocity while keeping the arrival velocity intact.
 * Return null if the local-second basis cannot retain the admitted motion.
 */
export function encodeHumanPolynomial(
  times: readonly number[],
  keys: readonly IKey[],
  width: 1 | 3,
  at: (time: number, key: number) => readonly number[],
  rate: NonNullable<IHumanKeyReader["rate"]>,
  rootStops: boolean,
): IAutoMovieMotionHumanPreparedCurve | null {
  let from: readonly number[] = at(times[0]!, 0);
  if (times.length === 1)
    return { times, width, degree: 0, coefficients: from };
  const degree: 3 | 5 = keys.some(
    (key: IKey, i: number): boolean =>
      i > 0 && key.type === "stop" && keys[i - 1]!.type === "stop",
  ) ? 5 : 3;
  const coefficients: number[] = new Array<number>(
    (times.length - 1) * width * (degree + 1),
  );
  let cursor: number = 0;
  let minimumJerk: boolean = rootStops && width === 3;
  for (let i: number = 1; i < times.length; ++i) {
    const start: number = times[i - 1]!;
    const end: number = times[i]!;
    const h: number = end - start;
    if (!(h > 0 && Number.isFinite(h))) return null;
    const to: readonly number[] = at(end, i);
    if (keys[i - 1]!.type === "stop" && keys[i]!.type === "stop") {
      // Flash and Hogan (1985). Keep the root's division order so a
      // constant translation leaves shared displacements unchanged.
      for (let axis: number = 0; axis < width; ++axis) {
        const y: number = from[axis]!;
        const delta: number = to[axis]! - y;
        const scale: number = delta / h / h / h;
        const cubic: number = 10 * scale;
        const quartic: number = -15 * scale / h;
        const quintic: number = 6 * scale / h / h;
        const displacement: number = ((quintic * h +
          quartic) * h +
          cubic) *
          h *
          h *
          h;
        if (!retainsHumanPolynomial(y, delta, displacement)) return null;
        // At subnormal displacements several rounded terms can cancel at
        // the end. Check their normalized weights and the symmetry point.
        if (delta !== 0 && Math.abs(delta) < 2 ** -1022) {
          const half: number = h / 2;
          if (
            !retainsHumanPolynomial(0, 10 * delta, cubic * h * h * h) ||
            !retainsHumanPolynomial(0, -15 * delta, quartic * h * h * h * h) ||
            !retainsHumanPolynomial(0, 6 * delta, quintic * h * h * h * h * h) ||
            !retainsHumanPolynomial(
              y, delta / 2, ((quintic * half + quartic) * half + cubic) * half * half * half,
            )
          ) return null;
        }
        coefficients[cursor++] = y;
        coefficients[cursor++] = 0;
        coefficients[cursor++] = 0;
        coefficients[cursor++] = cubic;
        coefficients[cursor++] = quartic;
        coefficients[cursor++] = quintic;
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
        const delta: number = to[axis]! - y;
        const slope: number = delta / h;
        const q: number = (velocity + incoming[axis]! - 2 * slope) / h;
        const quadratic: number = (slope - velocity) / h - q;
        const cubic: number = q / h;
        const scaled: number = cubic * h;
        const displacement: number = ((scaled + quadratic) * h + velocity) * h;
        // Both higher powers can vanish while the linear term alone reaches
        // the endpoint. The cubic coefficient also fixes the incoming rate.
        const residual: number = scaled * h -
          ((velocity -
          slope) +
          (incoming[axis]! -
          slope));
        if (!retainsHumanPolynomial(y, delta, displacement, residual * h))
          return null;
        coefficients[cursor++] = y;
        coefficients[cursor++] = velocity;
        coefficients[cursor++] = quadratic;
        coefficients[cursor++] = cubic;
        if (degree === 5) {
          coefficients[cursor++] = 0;
          coefficients[cursor++] = 0;
        }
      }
    }
    from = to;
  }
  return {
    times,
    width,
    degree,
    coefficients,
    ...(minimumJerk ? { minimumJerk: true } : {}),
  };
}
