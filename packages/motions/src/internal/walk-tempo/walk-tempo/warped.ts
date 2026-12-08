import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkStationPlan } from "../IWalkStationPlan";
import type { IWalkTempoClock } from "../IWalkTempoClock";
import { makeWalkTempoClock as makeClock } from "../makeWalkTempoClock";
import { retimeWalk } from "../retimeWalk";
import { walkTempoStrikes } from "../walkTempoStrikes";

/**
 * The warp shared by the drawn and the entrained clocks.
 *
 * @param plan The stepping plan.
 * @param length Each step's film seconds from its index, its planned seconds
 *   and the foot whose strike begins it; above zero and under twice the
 *   planned seconds.
 * @returns The plan on the warped clock, or the plan itself when it names
 *   fewer than two heel strikes.
 */
export function warped(
  plan: IWalkStationPlan,
  length: (index: number, planned: number, side: AutoMovieHumanSide) => number,
): IWalkStationPlan {
  const clock: IWalkTempoClock | undefined = makeClock(
    walkTempoStrikes(plan),
    length,
  );
  return clock === undefined ? plan : retimeWalk(plan, clock);
}
