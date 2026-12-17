import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bendPrepareKnee } from "../../bend/bendPrepareKnee";
import type { IHumanReachSample } from "../IHumanReachSample";
import { prepareHumanReachPole } from "../prepareHumanReachPole";

/**
 * The knee's hint at a second: the pole's origin, or the place ahead of the
 * knee along the posture's heading.
 */
export function prepareKnee(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  pole: IAutoMovieMotionFrameTarget | undefined,
): IHumanReachSample<IAutoMovieVector3> {
  if (pole !== undefined) return prepareHumanReachPole(context, pole);
  const knee: ReturnType<typeof bendPrepareKnee> =
    bendPrepareKnee(context.body, side, 0);
  // A timed hint's second argument is seconds. The bend reader's optional
  // second argument is a heading in degrees, so leave it absent.
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => knee(
    posture,
  );
}
