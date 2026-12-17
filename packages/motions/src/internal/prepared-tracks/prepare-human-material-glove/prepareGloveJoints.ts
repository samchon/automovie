import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { prepareWritePreparedJoint } from "../../prepared-track-sampling/prepareWritePreparedJoint";

/** Bind the common fingers once, preserving arm-before-fingers display order. */
export function prepareGloveJoints(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  fingers: readonly IAutoMovieMotionHumanPreparedJoint[],
): (
  arm: readonly IAutoMovieMotionHumanPreparedJoint[],
) => (
  time: number,
) => IAutoMovieMotionHumanPosture {
  type Writer = ReturnType<typeof prepareWritePreparedJoint>;
  function bind(track: IAutoMovieMotionHumanPreparedJoint): Writer {
    return prepareWritePreparedJoint(body, track);
  }
  const digits: Writer[] = fingers.map(bind);
  return (
    arm: readonly IAutoMovieMotionHumanPreparedJoint[],
  ): (
    time: number,
  ) => IAutoMovieMotionHumanPosture => {
    const writers: Writer[] = arm.map(bind);
    return (time: number): IAutoMovieMotionHumanPosture => {
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...entry.joints,
      };
      for (const write of writers) write(time, joints);
      for (const write of digits) write(time, joints);
      return { ...entry, joints };
    };
  };
}
