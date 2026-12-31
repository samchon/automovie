import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import type { ILagCourse } from "./ILagCourse";
import type { ILooseState } from "./ILooseState";

/**
 * Bound how far the stored way of a point that lags leaves its law over a step, metres.
 *
 * With `u` as what it is off the end that it follows, the law is `u'' + 2 r u' + r² u = -h''` for the place `h` where it would
 * hang. The step solves it with the cubic through four readings of `h`, with one rate `r`, and is stored as a cubic itself. Each of
 * the three adds its share:
 *
 * - Where `h` is off its cubic by at most `m`, the point is by at most `(1 + 2 / e²) m`. That is the integral of the size of the
 *   answer `r (2 - r t) exp(-r t)` to it.
 * - Where the square of the rate changes, the difference follows the same law, driven by what the change takes from `u`. Taken by
 *   parts it is at most a share `a` of the greatest `u`, and so at most `a / (1 - a)` of that of the step.
 * - A cubic by the places and speeds of both ends leaves a way by at most `t⁴ / 384` of its fourth rate, which here is that of
 *   `(A + B t) exp(-r t)`. Where the step is long for the rate, what both are off the end bounds it better.
 *
 * What brings the point to its distance from the next one is in `boundLagWay`. What brings it out of a solid is in neither.
 *
 * @param state Places and speeds at the begin.
 * @param course The cubic on which the end goes.
 * @param at Place of the first number of the point in all lists.
 * @param rate Radians per second at which the step brings it back.
 * @param bends How fast the square of that rate can change, per second cubed.
 * @param miss Metres by which the end can leave the cubic.
 * @param reach Seconds of the time at whose first third the rate was read. It is longer than the step where that is a part of it.
 * @reference Birkhoff and Priver, Hermite interpolation errors for derivatives, 1967: the share 1/384.
 */
export function boundLagPoint(
  { places, speeds }: Pick<ILooseState, "places" | "speeds">,
  course: Pick<ILagCourse, "from" | "speeds" | "gains" | "jerks">,
  at: number,
  seconds: number,
  rate: number,
  bends: number,
  miss: number,
  reach: number = seconds,
): number {
  // Without a rate nothing brings it back, and it goes straight on.
  if (rate === 0) return bends === 0 ? 0 : Infinity;
  const [r2, r3]: readonly number[] = [rate * rate, rate * rate * rate];
  const lengthOf = (read: (k: number) => number): number => upperHypot3(read(at), read(at + 1), read(at + 2));
  const off = (k: number): number => places[k]! - course.from[k]!;
  const slips = (k: number): number => speeds[k]! - course.speeds[k]!;
  const gain = (k: number): number => course.gains[k]!;
  const jerk = (k: number): number => course.jerks[k]!;
  /** `r⁴ A` and `r³ B`. Both fade where the point has settled behind an end that speeds up. */
  const first = (k: number): number => r2! * (r2! * off(k) + gain(k)) - 2 * rate * jerk(k);
  const second = (k: number): number => first(k) + r3! * slips(k) + rate * jerk(k);

  /** Greatest `t exp(-r t)`, and the integral of it. */
  const grows: number = Math.min(seconds, 1 / (Math.E * rate));
  const sums: number = Math.min((seconds * seconds) / 2, 1 / r2!);
  const [away, quick]: readonly number[] = [lengthOf(off), lengthOf(slips)];
  const pulls: number = lengthOf(gain) + lengthOf(jerk) * seconds;
  /** Greatest `u` of the step. */
  const behind: number = away! + quick! * grows + pulls * sums;
  const target: number = (1 + 2 / (Math.E * Math.E)) * miss;

  let drift: number = 0;
  if (bends > 0) {
    // The rate is that of the first third, so the end lies farthest from it.
    const apart: number = (bends * 2 * reach) / 3;
    const least: number = r2! - apart;
    if (least <= 0) return Infinity;
    const share: number = (4 * apart * grows) / rate + sums * (bends / Math.sqrt(least) + apart);
    if (share >= 1) return Infinity;
    drift = (share * (behind + target + miss)) / (1 - share);
  }

  const square: number = seconds * seconds;
  /** Greatest speed of `u` at the end. */
  const leaves: number = quick! + (rate * away! + quick!) / Math.E + 2 * pulls * grows;
  // The fourth rate is `(r⁴ A - 4 r³ B + r³ B r t) exp(-r t)`, and `x exp(-x)` is at most `1 / e`.
  const stored: number = Math.min(
    ((square * square) / 384) * (lengthOf((k) => first(k) - 4 * second(k)) + lengthOf(second) / Math.E),
    2 * behind + (4 / 27) * seconds * (quick! + leaves),
  );
  return (target + drift + stored) * (1 + 4 * SPARE);
}
