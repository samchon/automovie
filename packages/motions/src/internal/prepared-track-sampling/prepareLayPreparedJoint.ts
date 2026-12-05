import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { prepareWritePreparedJoint } from "./prepareWritePreparedJoint";

/**
 * Write a joint's angles over the posture read, or add them to it.
 */
export function prepareLayPreparedJoint(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedJoint,
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const write: ReturnType<typeof prepareWritePreparedJoint> =
    prepareWritePreparedJoint(body, track);
  return (t, posture): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    write(t, joints);
    return { ...posture, joints };
  };
}
