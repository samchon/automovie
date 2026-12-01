import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { dropHumanPostureReach } from "./dropHumanPostureReach";
import { solveHumanPostureReach } from "./solveHumanPostureReach";

/*
 * How far a hip joint stands above the height from which its leg reaches an
 * ankle with `knee` degrees of knee flexion: the lowering that leg asks of
 * the root, by Pythagoras on the leg's length at that flexion and the ankle's
 * horizontal distance. For repeated reads of one body, use
 * `prepareHumanPostureShort`.
 * Parameter body: The performer's body.
 * Parameter hip: The hip joint, world metres.
 * Parameter ankle: The ankle, world metres.
 * Parameter knee: The least knee flexion, degrees.
 * Parameter step: The hip's largest vertical step a frame, metres, for the soft
 * band; absent, the reach is hard.
 * Returns: Metres, negative by the slack of a leg that reaches with more
 * flexion, and `-Infinity` for an ankle horizontally beyond the leg's
 * reach, which no lowering helps.
 */
export function humanPostureShort(
  body: IAutoMovieMotionHumanBody,
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  knee: number,
  step?: number,
): number {
  return dropHumanPostureReach(
    solveHumanPostureReach(body, knee, step),
    hip,
    ankle,
  );
}
