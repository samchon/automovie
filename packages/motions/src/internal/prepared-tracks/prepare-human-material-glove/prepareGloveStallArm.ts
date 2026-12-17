import { type AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../prepareHumanJointTrack";
import { asVector } from "./asVector";

/** Freeze the fitted clinical key poses into the same curves used in playback. */
export function prepareGloveStallArm(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLimb,
  read: (t: number) => IAutoMovieMotionHumanPosture,
  times: readonly number[],
  end: number,
): IAutoMovieMotionHumanPreparedJoint[] {
  const { upper, lower, effector } = body.chains[track.limb]!.chain;
  const poses: IAutoMovieMotionHumanPosture[] = times.map(read);
  return [upper, lower, effector].map((
    bone,
  ): IAutoMovieMotionHumanPreparedJoint =>
    prepareHumanJointTrack({
      bone, start: 0, end, blend: "replace",
      angles: times.map((time, index): AutoMovieCoreMotionKeyCurve.IVectorKey =>
        ({ type: "stop", time, value: asVector(poses[index]!.joints[bone]) })),
    }));
}
