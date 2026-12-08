import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanMountReachReach } from "./prepareHumanMountReachReach";

/**
 * How far a seated rider leans the trunk forward to reach what the hands
 * hold, the support standing where it does with the rider seated so
 * (`reach`).
 * Parameter body: The body.
 * Parameter seated: The seated posture.
 * Parameter points: What each hand holds, world metres.
 * Returns: Degrees of spine flexion to add; 0 when the arms reach as seated,
 * `LEAN` when they do not even then.
 */
export function prepareHumanMountRiderLean(
  body: IAutoMovieMotionHumanBody,
): (
  seated: IAutoMovieMotionHumanPosture,
  points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
) => number {
  const reach = prepareHumanMountReachReach(body);
  return (
    seated: IAutoMovieMotionHumanPosture,
    points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ): number => {
    const sides: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean => points[side] !== undefined,
    );
    return sides.length === 0 ? 0 : reach(seated, sides)(points);
  };
}
