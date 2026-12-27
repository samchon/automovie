import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import { hangPoints } from "./hangPoints";

/**
 * Read how the places at which points would hang go on over a span, as the
 * cubic polynomial through its begin, thirds, and end (`0, 1/3, 2/3, 1`).
 *
 * @param base Rest places of all points at a second.
 */
export function courseOfLag(
  one: ILooseCase,
  lag: ILooseLag,
  base: (second: number) => Float64Array,
  start: number,
  end: number,
): ICourse {
  const length: number = end - start;
  const third: number = start + length / 3;
  const twoThirds: number = start + (2 * length) / 3;
  const { places: y0 } = hangPoints(one, lag, base(start), start, "right");
  const { places: y1, rates } = hangPoints(
    one,
    lag,
    base(third),
    third,
    "left",
  );
  const { places: y2 } = hangPoints(
    one,
    lag,
    base(twoThirds),
    twoThirds,
    "left",
  );
  const { places: y3 } = hangPoints(one, lag, base(end), end, "left");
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
