import type { IAutoMovieVector3 } from "@automovie/interface";
import { findHumanLateralReachLean } from "../reach-placement/findHumanLateralReachLean";

/**
 * Finds the least admitted lean whose shoulder reaches the target's
 * lateral line and lies within reach, or uses the lean limit.
 *
 * Within the nonnegative angle range from zero to `limit`, the combined
 * lateral-line and reach conditions must stay true once met. The
 * shoulder reader gives the world point for a trial angle in degrees.
 *
 * @param props The shoulder reader, world target, outward side, reach in
 *   metres and maximum lean in degrees.
 * @returns Zero when upright reaches, otherwise the first admitted angle
 *   to the film's angular refinement, or the limit.
 */
export function prepareHumanTrunkLateralReach(props: {
  shoulder: (degrees: number) => IAutoMovieVector3;
  target: IAutoMovieVector3;
  side: -1 | 1;
  reach: number;
  limit: number;
}): number {
  return findHumanLateralReachLean(props);
}
