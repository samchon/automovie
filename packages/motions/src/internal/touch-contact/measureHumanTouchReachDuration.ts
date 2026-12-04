import type { LayHumanTouch } from "./LayHumanTouch";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";
import { prepareLaidHumanTouchReach } from "./prepareLaidHumanTouchReach";

/**
 * How long a touch's reach must take for its arms to keep within the audit's
 * travel bound (`humanArmObservationReaching`).
 */
/**
 * The shortest reach of a touch's hands: for each, from its arm at the entry
 * to the arm laid on its region with the elbow hung naturally, the longest of
 * them.
 * Parameter body: The body.
 * Parameter entry: The entry pose.
 * Parameter reached: The posture the arms are solved on at plan time.
 * Parameter hands: Each hand and its target.
 * Parameter effector: The part of the hand that touches.
 * Parameter region: A target's region at a posture and a second.
 * Parameter laid: How each hand is laid on its target.
 * Returns: Seconds.
 */
export function measureHumanTouchReachDuration(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMoviePose,
  reached: IAutoMovieMotionHumanPosture,
  hands: readonly (readonly [AutoMovieHumanSide, IAutoMovieMotionTarget])[],
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  region: (
    target: IAutoMovieMotionTarget,
  ) => IAutoMovieMotionHumanTouch.ITouch["region"],
  laid: LayHumanTouch,
): number {
  let longest: number = 0;
  const project: IAutoMovieMotionHumanPosture.Projection =
    body.projection;
  for (const [side, target] of hands) {
    longest = Math.max(
      longest,
      prepareLaidHumanTouchReach(body, reached, entry, side, effector)(
        region(target)(reached, 0, project),
        laid(side, target).tangent,
      ),
    );
  }
  return longest;
}
