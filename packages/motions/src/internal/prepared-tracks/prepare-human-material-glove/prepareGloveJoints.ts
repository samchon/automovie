import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { prepareWritePreparedJoint } from "../../prepared-track-sampling/prepareWritePreparedJoint";

/** The direct writer used for the same prepared joint tracks during evaluation. */
export function prepareGloveJoints(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
): (time: number) => IAutoMovieMotionHumanPosture {
  const writers = tracks.map((track) => prepareWritePreparedJoint(body, track));
  return (time): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...entry.joints };
    for (const write of writers) write(time, joints);
    return { ...entry, joints };
  };
}
