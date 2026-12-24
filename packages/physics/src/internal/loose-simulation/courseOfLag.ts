import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import { hangPoints } from "./hangPoints";

/**
 * Read how the places at which points would hang go on over a frame, as the parabola through its begin, its middle and its
 * end.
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
  const middle: number = (start + end) / 2;
  const length: number = end - start;
  const { places: from } = hangPoints(one, lag, base(start), start, "right");
  const { places: half, rates } = hangPoints(one, lag, base(middle), middle, "left");
  const { places: to } = hangPoints(one, lag, base(end), end, "left");
  return {
    from,
    to,
    speeds: from.map((value, k) => (4 * half[k] - 3 * value - to[k]) / length),
    gains: from.map((value, k) => (4 * (value - 2 * half[k] + to[k])) / (length * length)),
    rates,
  };
}

/** The way of all points over a frame, three numbers each. */
interface ICourse {
  /** Metres at its begin. */
  readonly from: Float64Array;

  /** Metres at its end. */
  readonly to: Float64Array;

  /** Metres per second at its begin. */
  readonly speeds: Float64Array;

  /** Metres per second squared. */
  readonly gains: Float64Array;

  /** Radians per second at which each point that follows comes back to that way, as in the middle. One number each, in their order. */
  readonly rates: Float64Array;
}
