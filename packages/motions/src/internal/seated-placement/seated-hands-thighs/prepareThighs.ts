import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IResting } from "./IResting";
import type { PalmRests as SeatedHandsThighsPalmRests } from "./PalmRests";
import type { Slides as SeatedHandsThighsSlides } from "./Slides";
import { prepareRestOn as seatedHandsThighsPrepareRestOn } from "./prepareRestOn";

/**
 * Measure only target surfaces this invocation will return.
 * Parameter body: The body.
 * Parameter sides: The hands to rest.
 * Parameter skin: The palms and thigh skin prepared once for the law.
 * Returns: From the posture with its legs placed, its resolved thigh, knee,
 * shoulder and hand bones, and each palm's slide along its thigh, metres,
 * where its action keeps a palm where it already lies (`prepareEntered`; the
 * thigh's front region where none is kept), each resting arm's goal.
 */
export function prepareThighs(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  skin?: SeatedHandsThighsPalmRests,
): (
  posture: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieResolvedBones,
  fixed?: SeatedHandsThighsSlides,
) => IAutoMovieMotionHumanPosture["limbs"] {
  const resting: IResting[] = sides.map(
    (side: AutoMovieHumanSide): IResting => ({
      side,
      goal: seatedHandsThighsPrepareRestOn(
        body,
        side,
        skin === undefined
          ? undefined
          : side === "left"
            ? skin.left
            : skin.right,
      ),
    }),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    bones: IAutoMovieResolvedBones,
    fixed?: SeatedHandsThighsSlides,
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { side, goal } of resting) {
      const arm: IAutoMovieHumanLimbGoal = goal(
        posture,
        bones,
        (side === "left" ? fixed?.left : fixed?.right) ?? 0,
      );
      if (side === "left") limbs.leftArm = arm;
      else limbs.rightArm = arm;
    }
    return limbs;
  };
}
