import { AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightHops } from "./IFlightHops";
import { SPARE } from "./SPARE";
import { upperTotal } from "./upperTotal";

/**
 * Bound what is left out where a ball lies down although it would still hop a little.
 *
 * The true ball leaves the face with the speed `u`, comes back after `2 u / a` under the load `a`, and leaves with the share `ε` of it. So it lies
 * after `2 u / (a (1 - ε))` seconds, and is never higher than `h = u² / (2 a)`.
 *
 * Up to any second the face has given it `a t - u + v` for each kilogram, with its speed `v` along the normal. Friction takes `λ` times that from
 * the slip along its direction. So its slip is that of a ball that lies from the begin on with a slip that is greater by `λ u`, but
 * for `λ v`. This rest is gone when it lies, and its integral is `λ` times the height. The given ball lies down over its first step, and
 * its speed along the normal goes evenly to 0 there, so the same holds for it.
 *
 * A slip of 0 stays with the ball that lies. The one that hops slips in the air by what draws it, and each landing takes that when friction can.
 *
 * @param leaves Speed along the normal with which the given ball leaves, above 0, metres per second.
 * @param astray By how much that of the true one may differ.
 * @param restitution Share of the closing speed with which it leaves again.
 * @param slip Slip of the given ball at the begin, metres per second along the face.
 * @param slipped By how much that of the true one may differ.
 * @param combined Whether the slip already includes the error of the normal impulse.
 * @param idle Slip that counts as none.
 * @param loads Least and greatest pull into the face over the time, metres per second squared.
 * @param draws What the slip gains but for friction at the begin, metres per second squared.
 * @param wanders By how much that may differ over the time in either flight.
 * @param lean Friction on the slip for each unit of the pull into the face.
 * @param step Seconds over which the given ball lies down.
 * @returns `null` where it never comes to rest, and where its slip may end while it hops.
 */
export function boundHops({ leaves, astray, restitution, slip, slipped, combined, idle, loads: [least, greatest], draws, wanders, lean, step }: {
  readonly leaves: number;
  readonly astray: number;
  readonly restitution: number;
  readonly slip: readonly number[];
  readonly slipped: number;
  readonly combined: boolean;
  readonly idle: number;
  readonly loads: readonly [number, number];
  readonly draws: readonly number[];
  readonly wanders: number;
  readonly lean: number;
  readonly step: number;
}): IFlightHops | null {
  if (least <= 0 || greatest === Infinity) return null;
  // A varying load can return the ball faster than it left. Compare the work over the same height in both directions.
  const ratio: number = Math.sqrt(upperDiv(greatest, least)) * (1 + SPARE);
  const back: number = lowerSum(1, -upperProduct(restitution, ratio));
  if (back <= 0) return null;
  const speed: number = upperSum(leaves, astray);
  /** Seconds of the first hop, and those after which the ball lies. */
  const hop: number = upperDiv(2 * speed, least);
  const lasts: number = upperDiv(hop, back);
  const height: number = upperDiv(upperProduct(speed, speed), 2 * least);
  const drawn: number = upperSum(AutoMovieGeometryVectorsOperations.norm(draws) * (1 + SPARE), wanders);
  const pace: number = AutoMovieGeometryVectorsOperations.norm(slip);
  // Between a speed of 0 at the end and that at the begin the given ball rises by at most this.
  const rises: number = Math.max(height, upperProduct(upperProduct(4 / 27, leaves), step) * (1 + SPARE));
  if (pace <= idle) {
    // A landing closes with no less than the root of the ratio of both loads leaves.
    const takes: number = lean * (1 + restitution) * Math.sqrt(least / greatest) * (1 - 4 * SPARE);
    if (upperDiv(2 * drawn, least) > takes) return null;
    const gained: number = upperProduct(drawn, hop);
    return { lasts, rises, speed: upperProduct(speed, ratio), slip: gained, way: upperProduct(gained, lasts), raise: [0, 0, 0], slipped: 0 };
  }
  /** Greatest friction on the slip over the time, metres per second. */
  const rubs: number = upperProduct(lean, upperSum(upperProduct(greatest, lasts), speed));
  const room: number = lowerSum(pace * (1 - SPARE), -upperTotal(slipped, upperProduct(drawn, lasts), rubs));
  if (room <= 0) return null;
  const along: readonly number[] = slip.map((one) => one / pace);
  const over: number = AutoMovieGeometryVectorsOperations.dot(draws, along);
  const aside: number = upperSum(AutoMovieGeometryVectorsOperations.norm(draws.map((one, axis) => one - over * along[axis]!)) * (1 + SPARE), wanders);
  /** How far the direction of the slip turns over the time. */
  const turns: number = upperDiv(upperProduct(aside, lasts), room);
  const slides: number = upperProduct(lean, upperProduct(speed, ratio));
  return {
    lasts, rises, speed: upperProduct(speed, ratio), slip: slides,
    // Both integrals start at zero and stay nonnegative. Their difference never exceeds the larger one.
    way: upperProduct(lean, Math.max(height, upperProduct(leaves, step) / 2)),
    raise: along.map((one) => lean * leaves * one),
    slipped: upperTotal(
      combined ? 0 : upperProduct(lean, astray), upperProduct(slides, upperDiv(slipped, room)),
      2 * upperProduct(rubs, turns), upperProduct(SPARE, pace),
    ),
  };
}
