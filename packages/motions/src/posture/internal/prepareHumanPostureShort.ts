import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPostureReach } from "./IHumanPostureReach";
import { dropHumanPostureReach } from "./dropHumanPostureReach";
import { solveHumanPostureReach } from "./solveHumanPostureReach";

/*
 * Prepare actual fixed thigh/shank lengths and minimum knee degrees once. The
 * cosine-law reach and its square root are solved here; each returned read
 * evaluates its current world-metre hip/ankle hypot, strict reach comparison
 * and vertical subtraction/square root, including negative slack and
 * -Infinity. Keep dimensions and knee unchanged or prepare again.
 * Parameter body: The performer's body.
 * Parameter knee: The least knee flexion, degrees.
 * Parameter step: The hip's largest vertical step a frame, metres, for the soft
 * band; absent, the reach is hard.
 * Returns: The drop reader of a world-metre hip and ankle.
 */
export function prepareHumanPostureShort(
  body: IAutoMovieMotionHumanBody,
  knee: number,
  step?: number,
): (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number {
  const reach: IHumanPostureReach = solveHumanPostureReach(body, knee, step);
  return (hip: IAutoMovieVector3, ankle: IAutoMovieVector3): number =>
    dropHumanPostureReach(reach, hip, ankle);
}
