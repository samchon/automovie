import type { AutoMovieBodySide } from "@automovie/interface";

import { SIDES } from "../../whole-body/SIDES";
import { otherOf } from "../../whole-body/otherOf";
import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";

/** Metres by which two plays may differ, each of which misses a stated place by the tolerance of the staging at most. */
const BOTH: number = 0.002002;

/**
 * Whether two plays of one act, each by its side, are mirror images at the middle plane of the
 * scene, in which the body stands and looks ahead.
 *
 * @param plays The play of either side.
 * @param places Moments of the act, each with the body and the part whose place it states. The part is
 *   named for the act of a side.
 */
export function assertMirrored(
  plays: Readonly<Record<AutoMovieBodySide, IPlayedActs>>,
  places: readonly (readonly [moment: string, body: string, part: (side: AutoMovieBodySide) => string])[],
): void {
  for (const [moment, body, part] of places) {
    const [left, right] = SIDES.map((side) => {
      const second: number = plays[side].second(moment);
      return { second, ...plays[side].frame(body, part(side), second).position };
    });
    assertNear(left!.second, right!.second, `the second of ${moment}`);
    assertNear(left!.x, -right!.x, `${part("left")} against ${part(otherOf("left"))} at ${moment}, x`, BOTH);
    for (const axis of ["y", "z"] as const) assertNear(left![axis], right![axis], `${part("left")} against ${part(otherOf("left"))} at ${moment}, ${axis}`, BOTH);
  }
}
