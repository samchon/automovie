import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { prepareWritePreparedLimb } from "./prepareWritePreparedLimb";

/**
 * Close a limb of the posture read on its goal's live frame.
 */
export function prepareLayPreparedLimb(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLimb,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const write: ReturnType<typeof prepareWritePreparedLimb> = prepareWritePreparedLimb(
    body,
    track,
  );
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const result: IAutoMovieMotionHumanPosture = {
      ...posture,
      joints: { ...posture.joints },
    };
    write(t, inputs, result);
    return result;
  };
}
