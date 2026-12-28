import type { ILooseHung } from "./ILooseHung";

/**
 * Tell how the places at which points would hang go on over a span, as the
 * cubic polynomial through its begin, thirds, and end (`0, 1/3, 2/3, 1`).
 *
 * @param length Seconds of the span.
 * @param hung Where they would hang at these four seconds.
 */
export function courseOfLag(
  length: number,
  [{ places: y0 }, { places: y1, rates }, { places: y2 }, { places: y3 }]: readonly [ILooseHung, ILooseHung, ILooseHung, ILooseHung],
): ICourse {
  const count: number = y0.length;
  const speeds: Float64Array = new Float64Array(count);
  const gains: Float64Array = new Float64Array(count);
  const jerks: Float64Array = new Float64Array(count);
  const inv2L: number = 1 / (2 * length);
  const invL2: number = 1 / (length * length);
  const invL3: number = 27 / (length * length * length);
  for (let k: number = 0; k < count; ++k) {
    const a: number = y0[k]!;
    const b: number = y1[k]!;
    const c: number = y2[k]!;
    const d: number = y3[k]!;
    speeds[k] = (-11 * a + 18 * b - 9 * c + 2 * d) * inv2L;
    gains[k] = (18 * a - 45 * b + 36 * c - 9 * d) * invL2;
    jerks[k] = (-a + 3 * b - 3 * c + d) * invL3;
  }
  return { from: y0, to: y3, speeds, gains, jerks, rates };
}

/** The cubic way of all points over a span, three numbers each. */
interface ICourse {
  /** Metres at its begin. */
  readonly from: Float64Array;

  /** Metres at its end. */
  readonly to: Float64Array;

  /** Metres per second at its begin. */
  readonly speeds: Float64Array;

  /** Metres per second squared at its begin. */
  readonly gains: Float64Array;

  /** Metres per second cubed across the cubic span. */
  readonly jerks: Float64Array;

  /** Radians per second at which each point that follows comes back to that way. One number each, in their order. */
  readonly rates: Float64Array;
}
