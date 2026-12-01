import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPostureReach } from "./IHumanPostureReach";
import { dropHumanPostureReach } from "./dropHumanPostureReach";
import { prepareSolveHumanPostureReach } from "./solveHumanPostureReach";

/*
 * How far a hip joint stands above the height from which its leg reaches an
 * ankle with `knee` degrees of knee flexion: the lowering that leg asks of
 * the root, by Pythagoras on the leg's length at that flexion and the ankle's
 * horizontal distance. The cosine-law reach and its square root are solved at
 * the knee's stage; each read evaluates its current world-metre hip/ankle
 * hypot, strict reach comparison and vertical subtraction/square root,
 * including negative slack and -Infinity. Keep dimensions and knee unchanged or
 * prepare again.
 * Parameter body: The performer's body.
 * Returns: The stage of the least knee flexion, degrees, and the hip's largest
 * vertical step a frame, metres, for the soft band; absent, the reach is hard.
 * Its reader gives the drop of a world-metre hip and ankle: metres, negative by
 * the slack of a leg that reaches with more flexion, and `-Infinity` for an
 * ankle horizontally beyond the leg's reach, which no lowering helps.
 */
export function prepareHumanPostureShort(
  body: IAutoMovieMotionHumanBody,
): (
  knee: number,
  step?: number,
) => (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number {
  const solve = prepareSolveHumanPostureReach(body);
  return (knee: number, step?: number) => {
    const reach: IHumanPostureReach = solve(knee, step);
    return (hip: IAutoMovieVector3, ankle: IAutoMovieVector3): number =>
      dropHumanPostureReach(reach, hip, ankle);
  };
}
