import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/*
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
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
    write(t, joints);
    return { ...posture, joints };
  };
}

/* Write one joint into a record owned by the current evaluation. */
export function prepareWritePreparedJoint(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedJoint,
): (t: number, joints: IAutoMovieMotionHumanPosture["joints"]) => void {
  const { bone }: IAutoMovieMotionHumanPreparedJoint = track;
  const angles: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    track.angles,
  );
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  if (track.blend === "replace") {
    const mix: ReturnType<typeof prepareMixPreparedJoint> =
      prepareMixPreparedJoint(
        body,
        bone,
        track.weight !== undefined || track.mask !== undefined,
      );
    return (t, joints): void => {
      const read: IAutoMovieVector3 = angles(t);
      joints[bone] = mix(joints[bone], [read.x, read.y, read.z], weight(t));
    };
  }
  return (t, joints): void => {
    const read: IAutoMovieVector3 = angles(t);
    const part: number = weight(t);
    const kept: IAutoMovieJointPose = body.projection.values(
      bone,
      (joints[bone]?.[0] ?? 0) + part * read.x,
      (joints[bone]?.[1] ?? 0) + part * read.y,
      (joints[bone]?.[2] ?? 0) + part * read.z,
    );
    joints[bone] = [kept.flexion ?? 0, kept.abduction ?? 0, kept.twist ?? 0];
  };
}
