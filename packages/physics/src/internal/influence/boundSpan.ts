import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { FRAME_BLUR } from "./FRAME_BLUR";
import type { IFrameBound } from "./IFrameBound";
import type { ISpanBound } from "./ISpanBound";

/**
 * Bound the distance of the origins of two frames over a time.
 *
 * With the way `d` and its rate `u` at the begin and an acceleration of at most `a`, the way at `t` lies within
 * `a t² / 2` of `d + u t`. The length of that line is greatest at an end, and its part along `d` is least at one. The
 * way changes by no more than the greatest speed either, which counts where no acceleration is known.
 *
 * @param from One frame at the begin, eighteen numbers.
 * @param to The other one.
 * @param seconds How long the time is, above 0 and rounded up.
 */
export function boundSpan(
  from: Float64Array,
  to: Float64Array,
  one: IFrameBound,
  other: IFrameBound,
  seconds: number,
): ISpanBound {
  const x: number = to[0]! - from[0]!;
  const y: number = to[1]! - from[1]!;
  const z: number = to[2]! - from[2]!;
  const u: number = to[12]! - from[12]!;
  const v: number = to[13]! - from[13]!;
  const w: number = to[14]! - from[14]!;
  const length: number = Math.sqrt(x * x + y * y + z * z);
  const along: number = length > 0 ? (x * u + y * v + z * w) / length : 0;
  const ex: number = x + u * seconds;
  const ey: number = y + v * seconds;
  const ez: number = z + w * seconds;
  const ahead: number = Math.sqrt(ex * ex + ey * ey + ez * ez);

  const both: number = upperSum(one.speed, other.speed);
  /** Error of the rate that was read. */
  const haze: number = upperProduct(2 * FRAME_BLUR, both);
  const gain: number = upperProduct(upperSum(one.acceleration, other.acceleration), seconds);
  const change: number = upperSum(haze, gain);
  const pace: number = Math.min(both, upperSum(upperHypot3(u, v, w), change));
  const way: number = upperProduct(pace, seconds);
  /** Error of both places, at the begin and wherever they are read again. */
  const blur: number = upperSum(
    upperProduct(4 * FRAME_BLUR, upperSum(one.reach, other.reach)),
    upperProduct(SPARE, upperSum(length, way)),
  );
  const bend: number = upperProduct(upperSum(haze, gain / 2), seconds);
  // An unbounded acceleration takes the bound of the speed, so no two infinities are combined.
  const isBent: boolean = bend === Infinity;
  const least: number = Math.max(
    0,
    length - way - blur,
    isBent ? 0 : Math.min(length, length + along * seconds) - bend - blur,
  );
  const greatest: number = upperSum(
    Math.min(upperSum(length, way), upperSum(Math.max(length, ahead), bend)),
    blur,
  );
  /** The way turns at most by its speed over its length, which moves its rate along itself. */
  const drift: number = least > 0 && !isBent
    ? upperSum(change, upperProduct(upperDiv(upperProduct(pace, pace), least), seconds))
    : Infinity;
  return {
    least,
    greatest,
    fastest: Math.min(pace, upperSum(upperSum(along, upperProduct(SPARE, pace)), drift)),
  };
}
