import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePickUpPostureShoulder } from "../../prop-handling/preparePickUpPostureShoulder";

/**
 * Whether a wrist goal lies within the straight arm's reach from its shoulder
 * in a posture: the reach `prepareReachable` refuses beyond, for a grasp
 * search to admit by (`HumanGrasp.reachable`'s `admits`), so the search never
 * chooses a wrist the law then refuses.
 * Parameter context: The action's context.
 * Parameter side: The arm.
 * Returns: At a posture the arm reaches from, whether a wrist goal is within
 * reach.
 */
export function prepareReaches(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean {
  const shoulder: ReturnType<typeof preparePickUpPostureShoulder> =
    preparePickUpPostureShoulder(context, side);
  const limit: number =
    context.body.measure.upperArm + context.body.measure.forearm;
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): ((wrist: IAutoMovieMotionHumanHand.IWrist) => boolean) => {
    const from: IAutoMovieVector3 = shoulder(posture);
    return (wrist: IAutoMovieMotionHumanHand.IWrist): boolean =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(wrist.point, from),
      ) <=
      limit + 1e-6;
  };
}
